package app.master.domain.category;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface CategoryRepository extends JpaRepository<Category, UUID> {
    @Query("SELECT c FROM Category c WHERE (c.user IS NULL OR c.user.email = :email) AND c.active = true")
    List<Category> findDefaultAndUserCategories(@Param("email") String email);
}