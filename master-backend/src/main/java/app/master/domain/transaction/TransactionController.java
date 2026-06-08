package app.master.domain.transaction;

import app.master.domain.category.dto.CategoryAnomalyDTO;
import app.master.domain.category.dto.BudgetSummaryDTO;
import app.master.domain.transaction.dto.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/transactions")
public class TransactionController {

    private final TransactionService transactionService;

    public TransactionController(TransactionService transactionService) {
        this.transactionService = transactionService;
    }

    @PostMapping
    public ResponseEntity<TransactionResponseDTO> create(@Valid @RequestBody TransactionRequestDTO dto) {
        TransactionResponseDTO response = transactionService.createTransaction(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<List<TransactionResponseDTO>> listAll() {
        List<TransactionResponseDTO> response = transactionService.listMyTransactions();
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        transactionService.deleteTransaction(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/subscriptions/suggestions")
    public ResponseEntity<List<SubscriptionSuggestionDTO>> getSuggestions() {
        List<SubscriptionSuggestionDTO> response = transactionService.getSubscriptionSuggestions();
        return ResponseEntity.ok(response);
    }

    @PutMapping("/subscriptions/mark")
    public ResponseEntity<Void> markAsSubscription(@RequestParam String description) {
        transactionService.markAsSubscription(description);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/subscriptions/active")
    public ResponseEntity<List<SubscriptionSuggestionDTO>> getActiveSubscriptions() {
        return ResponseEntity.ok(transactionService.getActiveSubscriptions());
    }

    @PutMapping("/subscriptions/cancel")
    public ResponseEntity<Void> cancelSubscription(@RequestParam String description) {
        transactionService.cancelSubscription(description);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/insights/anomalies")
    public ResponseEntity<List<CategoryAnomalyDTO>> getAnomalies() {
        return ResponseEntity.ok(transactionService.detectAnomalies());
    }

    @GetMapping("/budgets/summary")
    public ResponseEntity<BudgetSummaryDTO> getBudgetSummary() {
        return ResponseEntity.ok(transactionService.getBudgetSummary());
    }

    @GetMapping("/reports/overview")
    public ResponseEntity<OverviewReportDTO> getOverviewReport() {
        return ResponseEntity.ok(transactionService.getMonthlyOverview());
    }

    @GetMapping("/reports/trends")
    public ResponseEntity<List<MonthlyTrendDTO>> getTrends() {
        return ResponseEntity.ok(transactionService.getExpenseTrends());
    }

    @PostMapping("/seed")
    public ResponseEntity<java.util.Map<String, String>> seedData() {
        transactionService.seedHistoricalData();
        return ResponseEntity.ok(java.util.Map.of("message", "Sucesso! Foram gerados 6 meses de dados históricos no seu banco."));
    }
}