package app.master.domain.goal;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface GoalRepository extends JpaRepository<Goal, UUID> {

    @Query("SELECT g FROM Goal g JOIN FETCH g.user u WHERE u.email = :email ORDER BY g.createdAt DESC")
    List<Goal> findByUserEmail(@Param("email") String email);
}