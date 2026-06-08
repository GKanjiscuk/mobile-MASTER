package app.master.domain.stock.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record YahooSearchResponseDTO(List<YahooQuoteDTO> quotes) {}