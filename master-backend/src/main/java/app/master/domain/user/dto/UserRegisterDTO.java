package app.master.domain.user.dto;

import app.master.domain.user.PrimaryGoal;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record UserRegisterDTO(
        @NotBlank(message = "O nome não pode estar vazio")
        String name,

        @NotBlank(message = "O email não pode estar vazio")
        @Email(message = "Formato de email inválido")
        String email,

        @NotBlank(message = "A senha não pode estar vazia")
        String password,

        @NotNull(message="O objetivo principal é obrigatório")
        PrimaryGoal primaryGoal
) {}