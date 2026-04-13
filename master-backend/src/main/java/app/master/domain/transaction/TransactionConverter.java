package app.master.domain.transaction;

import app.master.domain.transaction.dto.TransactionRequestDTO;
import app.master.domain.transaction.dto.TransactionResponseDTO;
import app.master.domain.category.Category;
import app.master.domain.user.User;
import org.springframework.stereotype.Component;

@Component
public class TransactionConverter {

    public TransactionResponseDTO toResponseDTO(Transaction t) {
        return new TransactionResponseDTO(
                t.getId(),
                t.getType(),
                t.getAmount(),
                t.getDescription(),
                t.getDate(),
                t.getOriginalCurrency(),
                t.getOriginalAmount(),
                t.getIsRecurring(),
                t.getLocationName(),
                t.getTravelCity(),
                t.getSplitWithCount(),
                t.getCategory().getId(),
                t.getCategory().getName(),
                t.getCategory().getIcon(),
                t.getCategory().getColor(),
                t.getCategory().getIsEssential()
        );
    }

    public Transaction toEntity(TransactionRequestDTO dto, User user, Category category) {
        return Transaction.builder()
                .type(dto.type())
                .amount(dto.amount())
                .description(dto.description())
                .date(dto.date())
                .originalCurrency(dto.originalCurrency())
                .originalAmount(dto.originalAmount())
                .isRecurring(dto.isRecurring() != null ? dto.isRecurring() : false)
                .locationName(dto.locationName())
                .travelCity(dto.travelCity())
                .splitWithCount(dto.splitWithCount() != null ? dto.splitWithCount() : 1)
                .category(category)
                .user(user)
                .build();
    }
}