package app.master.domain.mock;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/mock-bank")
public class MockBankController {

    @PostMapping("/auth")
    public ResponseEntity<Map<String, String>> authenticate() {
        try {
            Thread.sleep(1500);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }

        return ResponseEntity.ok(Map.of(
                "access_token", "master_oauth_" + UUID.randomUUID().toString(),
                "expires_in", "3600",
                "token_type", "Bearer",
                "bank_name", "Nubank Mockado"
        ));
    }

    // Mudamos o cabeçalho para X-Mock-Token para não dar conflito com o JWT real do Spring Security
    @GetMapping("/invoice")
    public ResponseEntity<List<Map<String, Object>>> getInvoice(@RequestHeader("X-Mock-Token") String token) {
        if (token == null || !token.startsWith("Bearer master_oauth_")) {
            return ResponseEntity.status(401).build();
        }

        List<Map<String, Object>> invoiceItems = List.of(
                Map.of("description", "Uber *Trip", "amount", 25.50, "date", LocalDateTime.now().minusDays(1), "categoryHint", "Transporte"),
                Map.of("description", "Netflix", "amount", 39.90, "date", LocalDateTime.now().minusDays(3), "categoryHint", "Assinatura"),
                Map.of("description", "Ifood *Burger", "amount", 45.00, "date", LocalDateTime.now().minusDays(5), "categoryHint", "Alimentação"),
                Map.of("description", "Amazon Prime", "amount", 14.90, "date", LocalDateTime.now().minusDays(10), "categoryHint", "Assinatura"),
                Map.of("description", "Farmácia DROGASIL", "amount", 189.90, "date", LocalDateTime.now().minusDays(12), "categoryHint", "Saúde")
        );

        return ResponseEntity.ok(invoiceItems);
    }
}