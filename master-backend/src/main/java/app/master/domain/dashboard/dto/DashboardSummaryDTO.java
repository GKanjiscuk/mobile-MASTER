package app.master.domain.dashboard.dto;

import java.math.BigDecimal;
import java.util.List;

public record DashboardSummaryDTO(
        BigDecimal totalExpense,
        List<CategorySumDTO> expensesByCategory
) {}