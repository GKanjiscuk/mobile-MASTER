package app.master.domain.category;

import app.master.domain.category;
import app.master.category.CategoryRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Arrays;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CategoryServiceTest {

    @Mock
    private CategoryRepository categoryRepository;

    @InjectMocks
    private CategoryService categoryService; // Assumindo que você tenha um CategoryService

    private Category cat1;
    private Category cat2;

    @BeforeEach
    void setUp() {
        cat1 = new Category(UUID.randomUUID(), "Alimentação", "#FF0000", "food");
        cat2 = new Category(UUID.randomUUID(), "Transporte", "#00FF00", "car");
    }

    @Test
    @DisplayName("Deve retornar a lista de categorias do sistema")
    void shouldReturnAllCategories() {
        // Arrange
        when(categoryRepository.findAll()).thenReturn(Arrays.asList(cat1, cat2));

        // Act
        List<Category> result = categoryService.getAllCategories();

        // Assert
        assertNotNull(result);
        assertEquals(2, result.size());
        assertEquals("Alimentação", result.get(0).getName());
        verify(categoryRepository, times(1)).findAll();
    }
}
