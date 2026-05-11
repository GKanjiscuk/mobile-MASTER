package app.master.domain.category.dto;

import java.math.BigDecimal;

public record BudgetCategoryDTO(
        String name,
        BigDecimal limitAmount,
        BigDecimal spentAmount,
        Double percentageUsed
) {}