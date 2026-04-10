package app.master.domain.transaction.dto;

import app.master.domain.transaction.TransactionType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record TransactionRequestDTO(
        @NotNull(message = "O valor da transação é obrigatório")
        TransactionType type,

        @NotNull(message = "O valor da transação é obrigatório")

        BigDecimal amount,

        @NotBlank(message = "A descrição é obrigatória")
        String description,

        @NotNull(message = "A data é obrigatória")
        LocalDateTime date,

        String originalCurrency, // moeda original da transação -> registro com conversão automatica

        Boolean isRecurring, // para serviços de assinatura

        String locationName,

        String travelCity, // para a feature de modo viagem

        Integer splitWithCount,

        @NotNull(message = "A categoria não pode ser nula")
        UUID categoryId) {}
