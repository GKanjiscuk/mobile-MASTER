package app.master.domain.stock;

import app.master.domain.stock.dto.StockRequestDTO;
import app.master.domain.stock.dto.StockResponseDTO;
import app.master.domain.stock.dto.StockSuggestionDTO;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/stocks")
public class StockController {

    private final StockService stockService;

    public StockController(StockService stockService) {
        this.stockService = stockService;
    }

    @PostMapping
    public ResponseEntity<Void> addFavorite(@Valid @RequestBody StockRequestDTO dto) {
        stockService.addFavoriteStock(dto);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @DeleteMapping("/{ticker}")
    public ResponseEntity<Void> removeFavorite(@PathVariable String ticker) {
        stockService.removeFavoriteStock(ticker);
        return ResponseEntity.noContent().build();
    }

    @GetMapping
    public ResponseEntity<List<StockResponseDTO>> getMyPortfolio() {
        return ResponseEntity.ok(stockService.getMyStocksPortfolio());
    }
    @GetMapping("/search")
    public ResponseEntity<List<StockSuggestionDTO>> search(@RequestParam String q) {
        return ResponseEntity.ok(stockService.searchStocks(q));
    }
}