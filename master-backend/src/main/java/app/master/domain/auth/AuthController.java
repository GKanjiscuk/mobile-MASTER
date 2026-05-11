package app.master.domain.auth;

import app.master.domain.auth.dto.AuthResponseDTO;
import app.master.domain.user.User;
import app.master.domain.user.UserService;
import app.master.domain.auth.dto.LoginDTO;
import app.master.domain.user.dto.UserRegisterDTO;
import app.master.core.security.TokenService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final UserService userService;
    private final AuthenticationManager authenticationManager;
    private final TokenService tokenService;
    private final AuthorizationService authorizationService;

    public AuthController(UserService userService, AuthenticationManager authenticationManager, TokenService tokenService, AuthorizationService authorizationService) {
        this.userService = userService;
        this.authenticationManager = authenticationManager;
        this.tokenService = tokenService;
        this.authorizationService = authorizationService;
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponseDTO> login(@RequestBody @Valid LoginDTO data) {
        var usernamePassword = new UsernamePasswordAuthenticationToken(data.email(), data.password());
        var auth = this.authenticationManager.authenticate(usernamePassword);

        User user = (User) auth.getPrincipal();

        var token = tokenService.generateToken(user);

        return ResponseEntity.ok(new AuthResponseDTO(token, user.getName(), user.getMonthlyIncome()));
    }

    @PostMapping("/register")
    public ResponseEntity<Void> register(@Valid @RequestBody UserRegisterDTO dto) {
        userService.registerUser(dto);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponseDTO> refreshToken(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        String token = authHeader.replace("Bearer ", "");
        String email = tokenService.getSubjectFromExpiredToken(token);

        if (email == null || email.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build(); // Token inválido ou adulterado
        }

        // Busca o usuário atualizado
        User user = (User) authorizationService.loadUserByUsername(email);

        // Gera o novo token
        String newToken = tokenService.generateToken(user);

        return ResponseEntity.ok(new AuthResponseDTO(newToken, user.getName(), user.getMonthlyIncome()));
    }
}