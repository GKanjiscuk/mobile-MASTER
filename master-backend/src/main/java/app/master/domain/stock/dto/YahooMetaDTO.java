package app.master.domain.stock.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.math.BigDecimal;

@JsonIgnoreProperties(ignoreUnknown = true)
public record YahooMetaDTO(
        String currency,
        String symbol,
        BigDecimal regularMarketPrice,
        BigDecimal chartPreviousClose
) {}