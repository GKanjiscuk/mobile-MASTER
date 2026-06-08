package app.master.domain.notification;

import app.master.domain.user.User;
import app.master.domain.user.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/users/push-token")
public class PushTokenController {

    private final UserRepository userRepository;

    public PushTokenController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @PutMapping
    public ResponseEntity<Void> savePushToken(
            @AuthenticationPrincipal User currentUser,
            @RequestBody PushTokenRequest request
    ) {
        currentUser.setExpoPushToken(request.token());
        userRepository.save(currentUser);
        System.out.println(">>> [Push] Token salvo para: " + currentUser.getEmail());
        return ResponseEntity.ok().build();
    }

    public record PushTokenRequest(String token) {}
}