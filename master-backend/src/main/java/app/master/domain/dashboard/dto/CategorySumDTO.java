package app.master.domain.dashboard.dto;

import java.math.BigDecimal;

public record CategorySumDTO(
        String categoryName,
        String color,
        String icon,
        BigDecimal totalAmount
) {}