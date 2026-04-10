package app.master.domain.category.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import java.math.BigDecimal;

public record CategoryRequestDTO(
        @NotBlank(message = "O nome da categoria é obrigatório")
        String name,

        String icon,

        String color,

        @NotNull(message = "Informe se a categoria é essencial")
        Boolean isEssential,

        @PositiveOrZero(message = "O limite de orçamento não pode ser negativo")
        BigDecimal budgetLimit
) {}