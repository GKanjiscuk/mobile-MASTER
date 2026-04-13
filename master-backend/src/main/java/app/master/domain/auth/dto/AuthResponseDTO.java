package app.master.domain.auth.dto;

import java.math.BigDecimal;

public record AuthResponseDTO(
        String token,
        String name,
        BigDecimal monthlyIncome
) {}