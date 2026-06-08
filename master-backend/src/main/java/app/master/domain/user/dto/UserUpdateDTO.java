package app.master.domain.user.dto;

import java.math.BigDecimal;

public record UserUpdateDTO(
        BigDecimal monthlyIncome,
        String incomeType,
        Integer incomeDay,
        String primaryGoal,

        String phoneNumber
) {}