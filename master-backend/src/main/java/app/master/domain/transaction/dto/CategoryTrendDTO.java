package app.master.domain.transaction.dto;

import java.math.BigDecimal;

public record CategoryTrendDTO(String name, String color, BigDecimal amount) {}