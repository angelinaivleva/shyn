package kz.shyn.dto;

import java.time.Instant;

public record ParticipantResponse(Long registrationId, Long userId, String displayName, String email,
                                  String status, Long waitlistPosition, Instant joinedAt) {
}
