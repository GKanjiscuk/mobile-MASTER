package app.master.core.config;

import app.master.domain.category.Category;
import app.master.domain.category.CategoryRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class DatabaseSeeder implements CommandLineRunner {

    private final CategoryRepository categoryRepository;

    public DatabaseSeeder(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    @Override
    public void run(String... args) throws Exception {
        if (categoryRepository.count() == 0) {
            List<Category> defaultCategories = List.of(
                    Category.builder().name("Alimentação").icon("coffee").color("#FF9F0A").isEssential(true).active(true).build(),
                    Category.builder().name("Moradia").icon("home").color("#FF453A").isEssential(true).active(true).build(),
                    Category.builder().name("Transporte").icon("truck").color("#FFD60A").isEssential(true).active(true).build(),
                    Category.builder().name("Educação").icon("book").color("#32ADE6").isEssential(true).active(true).build(),
                    Category.builder().name("Saúde").icon("heart").color("#30D158").isEssential(true).active(true).build(),
                    Category.builder().name("Lazer").icon("shopping-bag").color("#BF5AF2").isEssential(false).active(true).build(),
                    Category.builder().name("Renda/Salário").icon("dollar-sign").color("#00D6BA").isEssential(true).active(true).build(),
                    Category.builder().name("Investimentos").icon("trending-up").color("#32ADE6").isEssential(false).active(true).build()
            );

            categoryRepository.saveAll(defaultCategories);
            System.out.println("✅ Categorias padrão inseridas com sucesso no banco de dados!");
        }
    }
}