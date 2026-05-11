package app.master.domain.category.dto;

import java.math.BigDecimal;

public record CategoryExpenseDetailDTO(
        String categoryName,
        String color,
        String icon,
        BigDecimal amount,
        Double percentage
) {}