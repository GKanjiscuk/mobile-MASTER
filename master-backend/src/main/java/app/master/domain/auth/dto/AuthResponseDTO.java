package app.master.domain.auth.dto;

public record AuthResponseDTO(
        String token,
        String name
) {}