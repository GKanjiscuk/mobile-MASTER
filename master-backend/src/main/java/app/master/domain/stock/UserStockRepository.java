package app.master.domain.stock;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface UserStockRepository extends JpaRepository<UserStock, UUID> {
    List<UserStock> findAllByUserId(UUID userId);
    boolean existsByUserIdAndTicker(UUID userId, String ticker);
    void deleteByUserIdAndTicker(UUID userId, String ticker);
}