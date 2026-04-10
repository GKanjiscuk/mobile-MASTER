package app.master.domain.category;

import app.master.domain.category.dto.CategoryRequestDTO;
import app.master.domain.category.dto.CategoryResponseDTO;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/categories")
public class CategoryController {
    private final CategoryService categoryService;

    public CategoryController(CategoryService categoryService){
        this.categoryService = categoryService;
    }

    @PostMapping
    public ResponseEntity<CategoryResponseDTO> create(@Valid @RequestBody
                                                      CategoryRequestDTO dto){
        CategoryResponseDTO response = categoryService.createCategory(dto);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity< List<CategoryResponseDTO> > listAll(){
        List<CategoryResponseDTO> response = categoryService.listMyCategories();
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> archive(@PathVariable UUID id) {
        categoryService.archiveCategory(id);
        return ResponseEntity.noContent().build();
    }
}
