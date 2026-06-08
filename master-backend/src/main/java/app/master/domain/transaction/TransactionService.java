package app.master.domain.transaction;

import app.master.domain.category.dto.CategoryAnomalyDTO;
import app.master.domain.category.dto.BudgetCategoryDTO;
import app.master.domain.category.dto.BudgetSummaryDTO;
import app.master.domain.category.dto.CategoryExpenseDetailDTO;
import app.master.domain.goal.Goal;
import app.master.domain.goal.GoalRepository;
import app.master.domain.transaction.dto.*;
import app.master.domain.category.Category;
import app.master.domain.user.User;
import app.master.domain.category.CategoryRepository;
import app.master.domain.user.UserRepository;
import jakarta.transaction.Transactional;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import app.master.domain.dashboard.dto.CategorySumDTO;

import java.math.RoundingMode;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.List;
import java.util.UUID;

@Service
public class TransactionService {

    private final TransactionRepository transactionRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final TransactionConverter converter;
    private final GoalRepository goalRepository;

    public TransactionService(TransactionRepository transactionRepository,
                              CategoryRepository categoryRepository,
                              UserRepository userRepository,
                              TransactionConverter converter,
                              GoalRepository goalRepository) {
        this.transactionRepository = transactionRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.converter = converter;
        this.goalRepository = goalRepository;
    }

    private User getAuthenticatedUser() {
        var email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Usuário não encontrado"));
    }

    @Transactional
    public TransactionResponseDTO createTransaction(TransactionRequestDTO dto){
        User loggedUser = getAuthenticatedUser();
        Category category = categoryRepository.findById(dto.categoryId())
                .orElseThrow(() -> new RuntimeException("Categoria não encontrada"));

        //segurança - IDOR
        if (category.getUser() != null && !category.getUser().getEmail().equals(loggedUser.getEmail())){
            throw new RuntimeException("Acesso negado: Esta categoria não pertence a você.");
        }

        Transaction transaction = converter.toEntity(dto, loggedUser, category);

        if (dto.goalId() != null) {
            Goal goal = goalRepository.findById(dto.goalId())
                    .orElseThrow(() -> new RuntimeException("Meta não encontrada"));
            if (!goal.getUser().getEmail().equals(loggedUser.getEmail())) {
                throw new RuntimeException("Acesso negado: Esta meta não pertence a você.");
            }
            BigDecimal novoSaldo = goal.getCurrentAmount().add(dto.amount());
            goal.setCurrentAmount(novoSaldo);
            goalRepository.save(goal);
            transaction.setGoal(goal);
        }

        Transaction savedTransaction = transactionRepository.save(transaction);
        return converter.toResponseDTO(savedTransaction);
    }

    public List<TransactionResponseDTO> listMyTransactions() {
        var email = SecurityContextHolder.getContext().getAuthentication().getName();
        List<Transaction> transactions = transactionRepository.findByUser_EmailOrderByDateDesc(email);

        return transactions.stream()
                .map(transaction -> converter.toResponseDTO(transaction))
                .toList();
    }

    @Transactional
    public void deleteTransaction(UUID id) {
        User loggedUser = getAuthenticatedUser();

        Transaction transaction = transactionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Transação não encontrada"));

        if (!transaction.getUser().getEmail().equals(loggedUser.getEmail())) {
            throw new RuntimeException("Acesso negado: Esta transação não pertence a você.");
        }

        if (transaction.getGoal() != null) {
            Goal goal = transaction.getGoal();
            BigDecimal saldoEstornado = goal.getCurrentAmount().subtract(transaction.getAmount());
            if (saldoEstornado.compareTo(BigDecimal.ZERO) < 0) {
                saldoEstornado = BigDecimal.ZERO;
            }

            goal.setCurrentAmount(saldoEstornado);
            goalRepository.save(goal);
        }

        transactionRepository.delete(transaction);
    }

    public List<SubscriptionSuggestionDTO> getSubscriptionSuggestions() {
        User user = getAuthenticatedUser();
        return transactionRepository.findSubscriptionSuggestions(user.getId());
    }

    @Transactional
    public void markAsSubscription(String description) {
        User user = getAuthenticatedUser();

        List<Transaction> transactions = transactionRepository
                .findByUserIdAndDescriptionIgnoreCase(user.getId(), description);

        for (Transaction tx : transactions) {
            tx.setIsRecurring(true);
        }
        transactionRepository.saveAll(transactions);
    }

    public List<SubscriptionSuggestionDTO> getActiveSubscriptions() {
        User user = getAuthenticatedUser();
        return transactionRepository.findActiveSubscriptions(user.getId());
    }

    @Transactional
    public void cancelSubscription(String description) {
        User user = getAuthenticatedUser();
        List<Transaction> transactions = transactionRepository
                .findByUserIdAndDescriptionIgnoreCase(user.getId(), description);

        for (Transaction tx : transactions) {
            tx.setIsRecurring(false);
        }
        transactionRepository.saveAll(transactions);
    }

    public List<CategoryAnomalyDTO> detectAnomalies() {
        User user = getAuthenticatedUser();

        LocalDateTime sixMonthsAgo = LocalDateTime.now().minusMonths(6).withDayOfMonth(1).withHour(0).withMinute(0);
        List<Transaction> transactions = transactionRepository.findExpensesSince(user.getId(), sixMonthsAgo);

        java.util.Map<Category, List<Transaction>> byCategory = transactions.stream()
                .collect(java.util.stream.Collectors.groupingBy(Transaction::getCategory));

        List<CategoryAnomalyDTO> anomalies = new java.util.ArrayList<>();
        java.time.YearMonth currentMonth = java.time.YearMonth.now();

        for (java.util.Map.Entry<Category, List<Transaction>> entry : byCategory.entrySet()) {
            Category cat = entry.getKey();
            List<Transaction> txs = entry.getValue();

            java.util.Map<java.time.YearMonth, BigDecimal> monthlyTotals = new java.util.HashMap<>();
            for (Transaction tx : txs) {
                java.time.YearMonth ym = java.time.YearMonth.from(tx.getDate());
                monthlyTotals.put(ym, monthlyTotals.getOrDefault(ym, BigDecimal.ZERO).add(tx.getAmount()));
            }

            BigDecimal currentMonthTotal = monthlyTotals.getOrDefault(currentMonth, BigDecimal.ZERO);
            monthlyTotals.remove(currentMonth);

            if (monthlyTotals.isEmpty() || currentMonthTotal.compareTo(BigDecimal.ZERO) == 0) {
                continue;
            }

            BigDecimal sum = BigDecimal.ZERO;
            for (BigDecimal total : monthlyTotals.values()) {
                sum = sum.add(total);
            }
            double mean = sum.doubleValue() / monthlyTotals.size();

            double varianceSum = 0;
            for (BigDecimal total : monthlyTotals.values()) {
                varianceSum += Math.pow(total.doubleValue() - mean, 2);
            }
            double stdDev = Math.sqrt(varianceSum / monthlyTotals.size());

            double threshold = mean + stdDev;

            if (currentMonthTotal.doubleValue() > threshold && currentMonthTotal.doubleValue() > mean * 1.2) {
                anomalies.add(new CategoryAnomalyDTO(
                        cat.getName(), cat.getIcon(), cat.getColor(),
                        currentMonthTotal, BigDecimal.valueOf(mean), BigDecimal.valueOf(threshold)
                ));
            }
        }

        anomalies.sort((a, b) -> b.currentMonthSpend().compareTo(a.currentMonthSpend()));
        return anomalies;
    }

    public BudgetSummaryDTO getBudgetSummary() {
        User user = getAuthenticatedUser();
        BigDecimal income = user.getMonthlyIncome() != null ? user.getMonthlyIncome() : BigDecimal.ZERO;


        java.time.LocalDateTime startOfMonth = java.time.YearMonth.now().atDay(1).atStartOfDay();


        List<Transaction> monthExpenses = transactionRepository.findExpensesSince(user.getId(), startOfMonth);

        BigDecimal spentEssentials = BigDecimal.ZERO;
        BigDecimal spentInvestments = BigDecimal.ZERO;
        BigDecimal spentLeisure = BigDecimal.ZERO;

        for (Transaction tx : monthExpenses) {
            Category cat = tx.getCategory();
            boolean isInvestment = cat.getName().toLowerCase().contains("investimento");
            boolean isEssential = cat.getIsEssential() != null && cat.getIsEssential();

            if (isInvestment) {
                spentInvestments = spentInvestments.add(tx.getAmount());
            } else if (isEssential) {
                spentEssentials = spentEssentials.add(tx.getAmount());
            } else {
                spentLeisure = spentLeisure.add(tx.getAmount());
            }
        }

        BigDecimal limitEssentials = income.multiply(new BigDecimal("0.50"));
        BigDecimal limitLeisure = income.multiply(new BigDecimal("0.30"));
        BigDecimal limitInvestments = income.multiply(new BigDecimal("0.20"));

        return new BudgetSummaryDTO(
                income,
                new BudgetCategoryDTO("Essenciais", limitEssentials, spentEssentials, calculatePercentage(spentEssentials, limitEssentials)),
                new BudgetCategoryDTO("Lazer e Livres", limitLeisure, spentLeisure, calculatePercentage(spentLeisure, limitLeisure)),
                new BudgetCategoryDTO("Investimentos", limitInvestments, spentInvestments, calculatePercentage(spentInvestments, limitInvestments))
        );
    }

    private Double calculatePercentage(BigDecimal spent, BigDecimal limit) {
        if (limit.compareTo(BigDecimal.ZERO) == 0) return 0.0;
        return spent.divide(limit, 4, java.math.RoundingMode.HALF_UP).multiply(new BigDecimal("100")).doubleValue();
    }

    public OverviewReportDTO getMonthlyOverview() {
        User user = getAuthenticatedUser();

        LocalDateTime currentMonthStart = YearMonth.now().atDay(1).atStartOfDay();
        LocalDateTime currentMonthEnd = YearMonth.now().atEndOfMonth().atTime(23, 59, 59, 999999999);

        LocalDateTime previousMonthStart = currentMonthStart.minusMonths(1);
        LocalDateTime previousMonthEnd = currentMonthStart.minusNanos(1);

        BigDecimal currentIncome = transactionRepository.sumAmountByTypeAndDateRange(
                user.getEmail(), TransactionType.INCOME, currentMonthStart, currentMonthEnd);
        BigDecimal currentExpense = transactionRepository.sumAmountByTypeAndDateRange(
                user.getEmail(), TransactionType.EXPENSE, currentMonthStart, currentMonthEnd);
        BigDecimal previousExpense = transactionRepository.sumAmountByTypeAndDateRange(
                user.getEmail(), TransactionType.EXPENSE, previousMonthStart, previousMonthEnd);

        currentIncome = currentIncome != null ? currentIncome : BigDecimal.ZERO;
        currentExpense = currentExpense != null ? currentExpense : BigDecimal.ZERO;
        previousExpense = previousExpense != null ? previousExpense : BigDecimal.ZERO;

        BigDecimal balance = currentIncome.subtract(currentExpense);

        Double expenseComparisonPercentage = 0.0;
        if (previousExpense.compareTo(BigDecimal.ZERO) > 0) {
            expenseComparisonPercentage = currentExpense.subtract(previousExpense)
                    .divide(previousExpense, 4, RoundingMode.HALF_UP)
                    .multiply(new BigDecimal("100"))
                    .doubleValue();
        } else if (currentExpense.compareTo(BigDecimal.ZERO) > 0) {
            expenseComparisonPercentage = 100.0;
        }

        List<CategorySumDTO> rawExpensesByCategory = transactionRepository.sumExpensesByCategory(
                user.getEmail(), currentMonthStart, currentMonthEnd);

        final BigDecimal finalCurrentExpense = currentExpense;

        List<CategoryExpenseDetailDTO> topExpenses = rawExpensesByCategory.stream()
                .limit(5)
                .map(cat -> {
                    Double percentage = 0.0;
                    if (finalCurrentExpense.compareTo(BigDecimal.ZERO) > 0) {
                        percentage = cat.totalAmount().divide(finalCurrentExpense, 4, RoundingMode.HALF_UP)
                                .multiply(new BigDecimal("100"))
                                .doubleValue();
                    }

                    return new CategoryExpenseDetailDTO(
                            cat.categoryName(),
                            cat.color(),
                            cat.icon(),
                            cat.totalAmount(),
                            percentage
                    );
                })
                .toList();

        return new OverviewReportDTO(
                currentIncome,
                currentExpense,
                balance,
                expenseComparisonPercentage,
                topExpenses
        );
    }

    public List<MonthlyTrendDTO> getExpenseTrends() {
        User user = getAuthenticatedUser();

        java.time.LocalDateTime sixMonthsAgo = java.time.LocalDateTime.now()
                .minusMonths(5).withDayOfMonth(1).withHour(0).withMinute(0);

        List<Transaction> expenses = transactionRepository.findExpensesSince(user.getId(), sixMonthsAgo);

        java.util.Map<java.time.YearMonth, List<Transaction>> byMonth = expenses.stream()
                .collect(java.util.stream.Collectors.groupingBy(tx -> java.time.YearMonth.from(tx.getDate())));

        List<MonthlyTrendDTO> trends = new java.util.ArrayList<>();
        java.time.YearMonth current = java.time.YearMonth.now().minusMonths(5);
        java.time.format.DateTimeFormatter formatter = java.time.format.DateTimeFormatter.ofPattern("MMM/yy", new java.util.Locale("pt", "BR"));

        for (int i = 0; i < 6; i++) {
            List<Transaction> txs = byMonth.getOrDefault(current, new java.util.ArrayList<>());

            BigDecimal total = txs.stream()
                    .map(Transaction::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            java.util.Map<Category, BigDecimal> byCat = txs.stream()
                    .collect(java.util.stream.Collectors.groupingBy(Transaction::getCategory,
                            java.util.stream.Collectors.mapping(Transaction::getAmount, java.util.stream.Collectors.reducing(BigDecimal.ZERO, BigDecimal::add))));

            List<CategoryTrendDTO> catTrends = byCat.entrySet().stream()
                    .map(e -> new CategoryTrendDTO(e.getKey().getName(), e.getKey().getColor(), e.getValue()))
                    .sorted((a, b) -> b.amount().compareTo(a.amount()))
                    .toList();

            String monthLabel = current.format(formatter).toUpperCase();
            trends.add(new MonthlyTrendDTO(monthLabel, total, catTrends));

            current = current.plusMonths(1);
        }
        return trends;
    }

    @Transactional
    public void seedHistoricalData() {
        User user = getAuthenticatedUser();

        List<Category> categories = categoryRepository.findDefaultAndUserCategories(user.getEmail());
        if (categories.isEmpty()) {
            throw new RuntimeException("Você precisa criar pelo menos uma categoria no app antes de popular o banco!");
        }

        java.util.Random random = new java.util.Random();
        java.time.LocalDateTime now = java.time.LocalDateTime.now();

        for (int i = 5; i >= 0; i--) {
            java.time.LocalDateTime monthDate = now.minusMonths(i);

            // ✅ CORREÇÃO: Adicionada a categoria ao salário para respeitar a constraint do banco
            Category salaryCategory = categories.get(0);

            Transaction salary = Transaction.builder()
                    .description("Salário Mensal")
                    .amount(java.math.BigDecimal.valueOf(5200.00))
                    .type(TransactionType.INCOME)
                    .date(monthDate.withDayOfMonth(5).withHour(10).withMinute(0))
                    .category(salaryCategory)
                    .user(user)
                    .build();
            transactionRepository.save(salary);

            int numExpenses = 5 + random.nextInt(8);
            for (int j = 0; j < numExpenses; j++) {
                Category cat = categories.get(random.nextInt(categories.size()));

                double randomAmount = 30 + (400 * random.nextDouble());

                Transaction expense = Transaction.builder()
                        .description("Gasto gerado: " + cat.getName())
                        .amount(java.math.BigDecimal.valueOf(randomAmount).setScale(2, java.math.RoundingMode.HALF_UP))
                        .type(TransactionType.EXPENSE)
                        .date(monthDate.withDayOfMonth(1 + random.nextInt(27)).withHour(14).withMinute(30))
                        .category(cat)
                        .user(user)
                        .build();
                transactionRepository.save(expense);
            }
        }
    }
}