package app.master.domain.stock.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record YahooResultDTO(YahooMetaDTO meta) {}