package app.master.domain.dashboard;

import app.master.domain.dashboard.dto.CategorySumDTO;
import app.master.domain.dashboard.dto.DashboardSummaryDTO;
import app.master.domain.transaction.TransactionRepository;
import app.master.domain.transaction.TransactionType;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.YearMonth;
import java.util.List;

@Service
public class DashboardService {

    private final TransactionRepository transactionRepository;

    public DashboardService(TransactionRepository transactionRepository) {
        this.transactionRepository = transactionRepository;
    }

    public DashboardSummaryDTO getCurrentMonthSummary() {

        var email = SecurityContextHolder.getContext().getAuthentication().getName();

        YearMonth currentMonth = YearMonth.now();
        LocalDateTime startDate = currentMonth.atDay(1).atStartOfDay();
        LocalDateTime endDate = currentMonth.atEndOfMonth().atTime(LocalTime.MAX);

        BigDecimal totalExpense = transactionRepository.sumAmountByTypeAndDateRange(
                email, TransactionType.EXPENSE, startDate, endDate);

        List<CategorySumDTO> expensesByCategory = transactionRepository.sumExpensesByCategory(
                email, startDate, endDate);

        return new DashboardSummaryDTO(totalExpense, expensesByCategory);
    }
}