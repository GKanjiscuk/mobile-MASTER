package app.master.domain.transaction;

import app.master.domain.dashboard.dto.CategorySumDTO;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public interface TransactionRepository extends JpaRepository<Transaction, UUID> {

    List<Transaction> findByUser_EmailOrderByDateDesc(String email);

    //query total de gastos
    @Query("SELECT COALESCE(SUM(t.amount), 0) FROM Transaction t " +
            "WHERE t.user.email = :email AND t.type = :type " +
            "AND t.date >= :startDate AND t.date <= :endDate")
    BigDecimal sumAmountByTypeAndDateRange(
            @Param("email") String email,
            @Param("type") TransactionType type,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate
    );

    // query valor total agrupado por categoria
    @Query("SELECT new app.master.domain.dashboard.dto.CategorySumDTO(c.name, c.color, SUM(t.amount)) " +
            "FROM Transaction t JOIN t.category c " +
            "WHERE t.user.email = :email AND t.type = 'EXPENSE' " +
            "AND t.date >= :startDate AND t.date <= :endDate " +
            "GROUP BY c.name, c.color " +
            "ORDER BY SUM(t.amount) DESC")
    List<CategorySumDTO> sumExpensesByCategory(
            @Param("email") String email,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate
    );
}