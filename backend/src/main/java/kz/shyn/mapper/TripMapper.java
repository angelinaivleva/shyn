package kz.shyn.mapper;

import kz.shyn.dto.GuideSummary;
import kz.shyn.dto.TripRequest;
import kz.shyn.dto.TripResponse;
import kz.shyn.entity.Trip;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;

@Component
public class TripMapper {

    /** Copies editable fields from the request onto the entity (create and update share this). */
    public void apply(TripRequest request, Trip trip) {
        trip.setTitle(request.title());
        trip.setRegion(request.region());
        trip.setDescription(blankToNull(request.description()));
        trip.setStartDate(request.startDate());
        trip.setDifficulty(request.difficulty());
        trip.setDistanceKm(request.distanceKm());
        trip.setElevationGainM(request.elevationGainM());
        trip.setMaxAltitudeM(request.maxAltitudeM());
        trip.setMaxParticipants(request.maxParticipants());
        trip.setMeetingPoint(blankToNull(request.meetingPoint()));
        trip.setElevationProfile(normaliseProfile(request.elevationProfile()));
    }

    /** Builds the response; counts and the caller's own status are computed by the service. */
    public TripResponse toResponse(Trip trip, TripStats stats, LocalDate today) {
        long available = Math.max(0, trip.getMaxParticipants() - stats.confirmed());
        return new TripResponse(trip.getId(), trip.getTitle(), trip.getRegion(), trip.getDescription(),
                trip.getStartDate(), trip.getDifficulty(), trip.getDistanceKm(), trip.getElevationGainM(),
                trip.getMaxAltitudeM(), trip.getMaxParticipants(), trip.getMeetingPoint(),
                parseProfile(trip.getElevationProfile()),
                new GuideSummary(trip.getGuide().getId(), trip.getGuide().getDisplayName()),
                stats.confirmed(), stats.waitlisted(), available, available == 0,
                trip.getStartDate().isBefore(today), stats.myStatus(), stats.myWaitlistPosition(),
                trip.getCreatedAt(), trip.getUpdatedAt());
    }

    public static List<Integer> parseProfile(String profile) {
        if (profile == null || profile.isBlank()) {
            return List.of();
        }
        return Arrays.stream(profile.split(",")).map(String::trim).map(Integer::valueOf).toList();
    }

    private static String normaliseProfile(String profile) {
        if (profile == null || profile.isBlank()) {
            return null;
        }
        return String.join(",", parseProfile(profile).stream().map(String::valueOf).toList());
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value;
    }

    /** Registration numbers for one trip plus the current user's status (null when anonymous). */
    public record TripStats(long confirmed, long waitlisted, String myStatus, Long myWaitlistPosition) {
        public static final TripStats EMPTY = new TripStats(0, 0, null, null);
    }
}
