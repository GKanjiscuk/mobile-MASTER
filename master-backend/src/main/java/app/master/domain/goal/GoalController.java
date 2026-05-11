package app.master.domain.goal;

import app.master.domain.goal.dto.GoalRequestDTO;
import app.master.domain.goal.dto.GoalResponseDTO;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/goals")
public class GoalController {

    private final GoalService goalService;

    public GoalController(GoalService goalService){
        this.goalService = goalService;
    }

    @PostMapping
    public ResponseEntity<GoalResponseDTO> create(@Valid @RequestBody GoalRequestDTO dto){
        GoalResponseDTO response = goalService.createGoal(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<List<GoalResponseDTO>> listAll(){
        List<GoalResponseDTO> response = goalService.listMyGoals();
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        goalService.deleteGoal(id);
        return ResponseEntity.noContent().build();
    }
}