package app.master.domain.scheduler;

import app.master.domain.user.User;
import app.master.domain.user.UserRepository;
import app.master.domain.transaction.Transaction;
import app.master.domain.transaction.TransactionRepository;
import app.master.domain.transaction.TransactionType;
import app.master.domain.transaction.dto.SubscriptionSuggestionDTO;
import app.master.domain.category.Category;
import app.master.domain.category.CategoryRepository;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Component
public class IncomeInjectionScheduler {

    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;
    private final CategoryRepository categoryRepository;

    public IncomeInjectionScheduler(UserRepository userRepository,
                                    TransactionRepository transactionRepository,
                                    CategoryRepository categoryRepository) {
        this.userRepository = userRepository;
        this.transactionRepository = transactionRepository;
        this.categoryRepository = categoryRepository;
    }

    @Scheduled(cron = "0 0 1 * * ?")
    @Transactional
    public void injectMonthlyIncomeAndSubscriptions() {
        System.out.println("Iniciando rotina de injeção de renda e cobrança de assinaturas...");

        int today = LocalDate.now().getDayOfMonth();
        List<User> usersToInject = userRepository.findByIncomeTypeAndIncomeDay("AUTO", today);
        List<Category> allCategories = categoryRepository.findAll();

        int incomeCount = 0;
        int subCount = 0;

        for (User user : usersToInject) {

            BigDecimal income = user.getMonthlyIncome();
            if (income != null && income.compareTo(BigDecimal.ZERO) > 0) {
                Category incomeCategory = allCategories.stream()
                        .filter(c -> c.getName().toLowerCase().contains("renda") || c.getName().toLowerCase().contains("salário"))
                        .findFirst()
                        .orElse(!allCategories.isEmpty() ? allCategories.get(0) : null);

                Transaction incomeTx = Transaction.builder()
                        .user(user)
                        .amount(income)
                        .type(TransactionType.INCOME)
                        .category(incomeCategory)
                        .description("Salário Automático (Via MASTER)")
                        .date(LocalDateTime.now())
                        .build();

                transactionRepository.save(incomeTx);
                incomeCount++;
            }

            List<SubscriptionSuggestionDTO> activeSubs = transactionRepository.findActiveSubscriptions(user.getId());

            for (SubscriptionSuggestionDTO sub : activeSubs) {
                Category subCat = categoryRepository.findById(sub.categoryId())
                        .orElse(!allCategories.isEmpty() ? allCategories.get(0) : null);

                Transaction subTx = Transaction.builder()
                        .user(user)
                        .amount(sub.approximateAmount())
                        .type(TransactionType.EXPENSE)
                        .category(subCat)
                        .description(sub.description())
                        .date(LocalDateTime.now())
                        .isRecurring(true)
                        .build();

                transactionRepository.save(subTx);
                subCount++;
            }
        }

        System.out.println("Rotina finalizada. " + incomeCount + " rendas e " + subCount + " assinaturas processadas.");
    }
}