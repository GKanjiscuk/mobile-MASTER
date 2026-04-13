package app.master.domain.user;

import app.master.domain.user.dto.UserUpdateDTO;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @PutMapping("/onboarding")
    public ResponseEntity<Void> updateOnboarding(@RequestBody UserUpdateDTO dto) {
        userService.updateOnboarding(dto);
        return ResponseEntity.noContent().build();
    }
}