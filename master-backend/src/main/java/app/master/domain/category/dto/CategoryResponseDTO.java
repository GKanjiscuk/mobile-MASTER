package app.master.domain.category.dto;

import java.math.BigDecimal;
import java.util.UUID;

public record CategoryResponseDTO(
        UUID id,
        String name,
        String icon,
        String color,
        Boolean isEssential,
        BigDecimal budgetLimit
) {}