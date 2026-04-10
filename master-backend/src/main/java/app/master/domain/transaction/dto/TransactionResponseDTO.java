package app.master.domain.transaction.dto;

import app.master.domain.transaction.TransactionType;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record TransactionResponseDTO(
        UUID id,
        TransactionType type,
        BigDecimal amount,
        String description,
        LocalDateTime date,
        String originalCurrency,
        Boolean isRecurring,
        String locationName,
        String travelCity,
        Integer splitWithCount,
        UUID categoryId,

        //infos da categoria para facilitar exibição no front
        String categoryName,
        String categoryIcon,
        String categoryColor
) {}