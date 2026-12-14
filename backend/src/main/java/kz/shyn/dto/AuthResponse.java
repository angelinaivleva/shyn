package kz.shyn.dto;

public record AuthResponse(String token, UserResponse user) {
}
