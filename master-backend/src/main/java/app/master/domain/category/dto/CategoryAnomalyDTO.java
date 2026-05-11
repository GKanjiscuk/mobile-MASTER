package app.master.domain.category.dto;

import java.math.BigDecimal;

public record CategoryAnomalyDTO(
        String categoryName,
        String categoryIcon,
        String categoryColor,
        BigDecimal currentMonthSpend,
        BigDecimal averageSpend,
        BigDecimal threshold
) {}