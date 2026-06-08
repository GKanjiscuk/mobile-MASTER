package app.master.domain.sms;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;

@ExtendWith(MockitoExtension.class)
class SmsServiceTest {

    @InjectMocks
    private SmsService smsService;

    @Test
    @DisplayName("Deve lidar graciosamente com falhas de API sem quebrar a aplicação")
    void shouldHandleSmsApiFailuresGracefully() {
        ReflectionTestUtils.setField(smsService, "accountSid", "INVALID_SID");
        ReflectionTestUtils.setField(smsService, "authToken", "INVALID_TOKEN");
        ReflectionTestUtils.setField(smsService, "fromPhoneNumber", "+10000000000");

        smsService.init();

        assertDoesNotThrow(() -> {
            smsService.sendReminderSms("+5511999999999", "Conta de Luz", "15/06");
        });
    }
}
