package kz.shyn.dto;

import java.time.Instant;

public record MyRegistrationResponse(Long id, String status, Long waitlistPosition, Instant createdAt, TripResponse trip) {
}
