package kz.shyn.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record TripResponse(
        Long id, String title, String region, String description, LocalDate startDate, int difficulty,
        BigDecimal distanceKm, Integer elevationGainM, Integer maxAltitudeM, int maxParticipants,
        String meetingPoint, List<Integer> elevationProfile, GuideSummary guide,
        long confirmedCount, long waitlistCount, long availableSeats, boolean full, boolean past,
        String myStatus, Long myWaitlistPosition, Instant createdAt, Instant updatedAt) {
}
