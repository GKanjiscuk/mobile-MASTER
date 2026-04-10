package app.master.domain.user;

import app.master.domain.user.dto.UserRegisterDTO;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public void registerUser(UserRegisterDTO dto) {

        if (userRepository.findByEmail(dto.email()).isPresent()) {
            throw new RuntimeException("Email já cadastrado");
        }

        String encodedPassword = passwordEncoder.encode(dto.password());

        User user = User.builder()
                .name(dto.name())
                .email(dto.email())
                .passwordHash(encodedPassword)
                .primaryGoal(dto.primaryGoal())
                .build();

        userRepository.save(user);
    }

    public void getUserByEmail(String email) {
        userRepository
                .findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Usuário não encontrado"));
    }
}