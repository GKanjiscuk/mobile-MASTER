package app.master.domain.goal;

import app.master.domain.goal.dto.GoalRequestDTO;
import app.master.domain.goal.dto.GoalResponseDTO;
import app.master.domain.user.User;
import app.master.domain.user.UserRepository;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Service
public class GoalService {

    private final GoalRepository goalRepository;
    private final UserRepository userRepository;

    public GoalService(GoalRepository goalRepository, UserRepository userRepository) {
        this.goalRepository = goalRepository;
        this.userRepository = userRepository;
    }

    private User getAuthenticatedUser() {
        var email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Usuário autenticado não encontrado no banco de dados"));
    }

    @Transactional
    public GoalResponseDTO createGoal(GoalRequestDTO dto) {
        User loggedUser = getAuthenticatedUser();

        Goal goal = Goal.builder()
                .title(dto.title())
                .targetAmount(dto.targetAmount())
                .currentAmount(BigDecimal.ZERO)
                .deadline(dto.deadline())
                .icon(dto.icon())
                .color(dto.color())
                .barcode(dto.barcode())
                .user(loggedUser)
                .build();

        Goal savedGoal = goalRepository.save(goal);

        return new GoalResponseDTO(
                savedGoal.getId(),
                savedGoal.getTitle(),
                savedGoal.getTargetAmount(),
                savedGoal.getCurrentAmount(),
                savedGoal.getDeadline(),
                savedGoal.getIcon(),
                savedGoal.getColor(),
                savedGoal.getBarcode()
        );
    }

    public List<GoalResponseDTO> listMyGoals() {
        var email = SecurityContextHolder.getContext().getAuthentication().getName();

        List<Goal> myGoals = goalRepository.findByUserEmail(email);

        return myGoals.stream()
                .map(g -> new GoalResponseDTO(
                        g.getId(), g.getTitle(), g.getTargetAmount(), g.getCurrentAmount(),
                        g.getDeadline(), g.getIcon(), g.getColor(),
                        g.getBarcode()
                )).toList();
    }

    @Transactional
    public void deleteGoal(UUID goalId) {
        User loggedUser = getAuthenticatedUser();

        Goal goal = goalRepository.findById(goalId)
                .orElseThrow(() -> new RuntimeException("Meta não encontrada"));
        if (!goal.getUser().getEmail().equals(loggedUser.getEmail())) {
            throw new RuntimeException("Acesso negado: Esta meta não pertence a você.");
        }

        goalRepository.delete(goal);
    }
}