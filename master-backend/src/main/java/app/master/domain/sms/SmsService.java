package app.master.domain.sms;

import app.master.domain.notification.PushNotificationService;
import com.twilio.Twilio;
import com.twilio.rest.api.v2010.account.Message;
import com.twilio.type.PhoneNumber;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class SmsService {

    @Value("${twilio.account_sid}")
    private String accountSid;

    @Value("${twilio.auth_token}")
    private String authToken;

    @Value("${twilio.phone_number}")
    private String fromPhoneNumber;

    private final PushNotificationService pushNotificationService;

    public SmsService(PushNotificationService pushNotificationService) {
        this.pushNotificationService = pushNotificationService;
    }

    @PostConstruct
    public void init() {
        Twilio.init(accountSid, authToken);
        System.out.println(">>> [Twilio] Inicializado. From number: " + fromPhoneNumber);
    }

    // ✅ Envia SMS + Push ao mesmo tempo
    public void sendReminderSms(String toPhoneNumber, String expoPushToken, String billName, String dueDate) {
        String messageText = String.format(
                "MASTER Aviso: O seu boleto '%s' vence no dia %s. Não se esqueça de pagar!",
                billName, dueDate
        );

        // 1. Dispara o SMS via Twilio
        System.out.println(">>> [Twilio] Enviando SMS para: " + toPhoneNumber);
        try {
            Message message = Message.creator(
                    new PhoneNumber(toPhoneNumber),
                    new PhoneNumber(fromPhoneNumber),
                    messageText
            ).create();
            System.out.println(">>> [Twilio] SUCESSO! SID: " + message.getSid());
        } catch (Exception e) {
            System.out.println(">>> [Twilio] ERRO: " + e.getMessage());
        }

        // 2. Dispara a notificação Push via Expo
        System.out.println(">>> [Push] Enviando push para token: " + expoPushToken);
        pushNotificationService.sendPushNotification(
                expoPushToken,
                "⚠️ Lembrete MASTER",
                "O boleto '" + billName + "' vence " + dueDate + "!"
        );
    }
}