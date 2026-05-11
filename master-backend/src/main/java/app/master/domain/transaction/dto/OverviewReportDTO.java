package app.master.domain.transaction.dto;

import app.master.domain.category.dto.CategoryExpenseDetailDTO;
import java.math.BigDecimal;
import java.util.List;

public record OverviewReportDTO(
        BigDecimal currentIncome,
        BigDecimal currentExpense,
        BigDecimal balance,
        Double expenseComparisonPercentage,
        List<CategoryExpenseDetailDTO> topExpenses
) {}