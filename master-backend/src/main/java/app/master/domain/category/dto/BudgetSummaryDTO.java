package app.master.domain.category.dto;
import java.math.BigDecimal;

public record BudgetSummaryDTO(
        BigDecimal totalIncome,
        BudgetCategoryDTO essentials,
        BudgetCategoryDTO leisure,
        BudgetCategoryDTO investments
) {}