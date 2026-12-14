package kz.shyn.dto;

import java.time.Instant;

public record RegistrationResponse(Long id, Long tripId, String status, Long waitlistPosition, Instant createdAt) {
}
