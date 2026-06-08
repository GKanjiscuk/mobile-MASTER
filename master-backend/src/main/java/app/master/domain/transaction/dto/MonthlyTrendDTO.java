package app.master.domain.transaction.dto;

import java.math.BigDecimal;
import java.util.List;

public record MonthlyTrendDTO(String month, BigDecimal total, List<CategoryTrendDTO> categories) {}