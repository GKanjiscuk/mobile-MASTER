package app.master.domain.goal.dto;

import java.math.BigDecimal;
import java.util.UUID;

public record GoalResponseDTO(
        UUID id,
        String title,
        BigDecimal targetAmount,
        BigDecimal currentAmount,
        String deadline,
        String icon,
        String color,
        String barcode
) {}