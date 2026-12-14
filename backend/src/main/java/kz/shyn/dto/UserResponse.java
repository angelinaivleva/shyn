package kz.shyn.dto;

import java.time.Instant;

public record UserResponse(Long id, String email, String displayName, String role, boolean blocked, Instant createdAt) {
}
