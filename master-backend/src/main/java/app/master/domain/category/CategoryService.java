package app.master.domain.category;

import app.master.domain.category.dto.CategoryRequestDTO;
import app.master.domain.category.dto.CategoryResponseDTO;
import app.master.domain.user.User;
import app.master.domain.user.UserRepository;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;

    public CategoryService(CategoryRepository categoryRepository, UserRepository userRepository) {
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
    }

    private User getAuthenticatedUser() {
        var email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Usuário autenticado não encontrado no banco de dados"));
    }

    @Transactional
    public CategoryResponseDTO createCategory(CategoryRequestDTO dto) {
        User loggedUser = getAuthenticatedUser();

        Category category = Category.builder()
                .name(dto.name())
                .icon(dto.icon())
                .color(dto.color())
                .isEssential(dto.isEssential())
                .budgetLimit(dto.budgetLimit())
                .user(loggedUser)
                .active(true)
                .build();

        Category savedCategory = categoryRepository.save(category);

        return new CategoryResponseDTO(
                savedCategory.getId(),
                savedCategory.getName(),
                savedCategory.getIcon(),
                savedCategory.getColor(),
                savedCategory.getIsEssential(),
                savedCategory.getBudgetLimit()
        );
    }

    public List<CategoryResponseDTO> listMyCategories() {
        var email = SecurityContextHolder.getContext().getAuthentication().getName();

        List<Category> myCategories = categoryRepository.findDefaultAndUserCategories(email);

        return myCategories.stream()
                .map(c -> new CategoryResponseDTO(
                        c.getId(), c.getName(), c.getIcon(), c.getColor(), c.getIsEssential(), c.getBudgetLimit()
                )).toList();
    }

    @Transactional
    public void archiveCategory(UUID categoryId) {
        User loggedUser = getAuthenticatedUser();

        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new RuntimeException("Categoria não encontrada"));

        if (category.getUser() == null) {
            throw new RuntimeException("Acesso negado: Categorias padrão do sistema não podem ser excluídas.");
        }

        if (!category.getUser().getEmail().equals(loggedUser.getEmail())) {
            throw new RuntimeException("Acesso negado: Esta categoria não pertence a você.");
        }

        category.setActive(false);
        categoryRepository.save(category);
    }
}