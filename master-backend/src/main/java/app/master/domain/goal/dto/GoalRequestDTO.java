package app.master.domain.goal.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.math.BigDecimal;

public record GoalRequestDTO(
        @NotBlank(message = "O título da meta é obrigatório")
        String title,

        @NotNull(message = "O valor alvo é obrigatório")
        @Positive(message = "O valor alvo deve ser maior que zero")
        BigDecimal targetAmount,

        String deadline,
        String icon,
        String color,
        String barcode
) {}