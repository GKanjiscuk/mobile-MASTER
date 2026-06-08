package app.master.domain.stock.dto;

import java.math.BigDecimal;

public record StockResponseDTO(
        String ticker,
        BigDecimal currentPrice,
        BigDecimal percentageChange,
        String currency
) {}