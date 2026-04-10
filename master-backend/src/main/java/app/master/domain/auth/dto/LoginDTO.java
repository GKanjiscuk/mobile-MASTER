package app.master.domain.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record LoginDTO(
        @NotBlank(message = "O email é obrigatório") @Email String email,
        @NotBlank(message = "A senha é obrigatória") String password
) {}