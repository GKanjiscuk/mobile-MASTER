package app.master.domain.notification;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.Map;

@Service
public class PushNotificationService {

    private static final String EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";
    private final HttpClient httpClient = HttpClient.newHttpClient();
    private final ObjectMapper objectMapper = new ObjectMapper();

    public void sendPushNotification(String expoPushToken, String title, String body) {
        if (expoPushToken == null || expoPushToken.isBlank()) {
            System.out.println(">>> [Push] Token nulo ou vazio, notificação ignorada.");
            return;
        }

        try {
            Map<String, Object> payload = Map.of(
                    "to", expoPushToken,
                    "title", title,
                    "body", body,
                    "sound", "default",
                    "priority", "high"
            );

            String json = objectMapper.writeValueAsString(List.of(payload));

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(EXPO_PUSH_URL))
                    .header("Content-Type", "application/json")
                    .header("Accept", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

            System.out.println(">>> [Push] Status: " + response.statusCode());
            System.out.println(">>> [Push] Resposta: " + response.body());

        } catch (Exception e) {
            System.out.println(">>> [Push] ERRO ao enviar notificação: " + e.getMessage());
            e.printStackTrace();
        }
    }
}