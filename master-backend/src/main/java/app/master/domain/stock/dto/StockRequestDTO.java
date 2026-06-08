package app.master.domain.stock.dto;

import jakarta.validation.constraints.NotBlank;

public record StockRequestDTO(
        @NotBlank(message = "O código da ação (ticker) é obrigatório")
        String ticker
) {}
