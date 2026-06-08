package app.master.domain.sms;

import app.master.domain.user.User;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/test-sms")
public class SmsTestController {

    private final SmsService smsService;

    public SmsTestController(SmsService smsService) {
        this.smsService = smsService;
    }

    @PostMapping
    public ResponseEntity<String> sendTestSms(@AuthenticationPrincipal User currentUser) {
        System.out.println(">>> [Controller] Rota /test-sms chamada para: " + currentUser.getEmail());

        // Pega o telefone e o push token diretamente do usuário autenticado
        smsService.sendReminderSms(
                currentUser.getPhoneNumber(),
                currentUser.getExpoPushToken(),
                "Apresentação",
                "Hoje"
        );

        return ResponseEntity.ok("SMS e Push disparados!");
    }
}