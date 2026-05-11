package app.master.domain.transaction.dto;

import java.math.BigDecimal;
import java.util.UUID;

public record SubscriptionSuggestionDTO(
        String description,
        BigDecimal approximateAmount,
        UUID categoryId
) {}