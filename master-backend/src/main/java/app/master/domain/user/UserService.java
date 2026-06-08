package app.master.domain.user;

import app.master.domain.user.dto.UserRegisterDTO;
import app.master.domain.user.dto.UserUpdateDTO;
import app.master.domain.user.exceptions.EmailAlreadyExistsException;
import org.springframework.security.core.context.SecurityContextHolder;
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

    private User getAuthenticatedUser() {
        var email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Usuário não encontrado"));
    }

    @Transactional
    public void registerUser(UserRegisterDTO dto) {
        if (userRepository.findByEmail(dto.email()).isPresent()) {
            throw new EmailAlreadyExistsException("Este e-mail já está em uso.");
        }
        String encodedPassword = passwordEncoder.encode(dto.password());

        User user = User.builder()
                .name(dto.name())
                .email(dto.email())
                .passwordHash(encodedPassword)
                .phoneNumber(dto.phoneNumber()) // NOVO CAMPO ADICIONADO AQUI 👇
                .primaryGoal(dto.primaryGoal())
                .build();
        userRepository.save(user);
    }

    @Transactional
    public void updateOnboarding(UserUpdateDTO dto) {
        User user = getAuthenticatedUser();

        if (dto.monthlyIncome() != null) {
            user.setMonthlyIncome(dto.monthlyIncome());
        }

        if (dto.incomeType() != null) {
            user.setIncomeType(dto.incomeType());
            user.setIncomeDay(dto.incomeDay());
        }

        if (dto.primaryGoal() != null) {
            user.setPrimaryGoal(PrimaryGoal.valueOf(dto.primaryGoal()));
        }

        if (dto.phoneNumber() != null) {
            user.setPhoneNumber(dto.phoneNumber());
        }

        userRepository.save(user);
    }

    public void getUserByEmail(String email) {
        userRepository
                .findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Usuário não encontrado"));
    }
}