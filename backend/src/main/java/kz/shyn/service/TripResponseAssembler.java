package kz.shyn.service;

import kz.shyn.dto.TripResponse;
import kz.shyn.entity.Registration;
import kz.shyn.entity.RegistrationStatus;
import kz.shyn.entity.Trip;
import kz.shyn.mapper.TripMapper;
import kz.shyn.mapper.TripMapper.TripStats;
import kz.shyn.repository.RegistrationRepository;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Turns Trip entities into TripResponse DTOs, adding confirmed/waitlist counts and the
 * current user's own status. Counts for a whole page are loaded with two grouped queries.
 */
@Service
public class TripResponseAssembler {
    private final RegistrationRepository registrationRepository;
    private final TripMapper tripMapper;
    private final TimeService timeService;

    public TripResponseAssembler(RegistrationRepository registrationRepository, TripMapper tripMapper, TimeService timeService) {
        this.registrationRepository = registrationRepository;
        this.tripMapper = tripMapper;
        this.timeService = timeService;
    }

    /**
     * Builds responses for a list of trips.
     *
     * @param trips  trips to convert, order is preserved
     * @param userId current user id, or null for anonymous requests
     * @return DTOs with counts and personal status
     */
    public List<TripResponse> toResponses(List<Trip> trips, Long userId) {
        if (trips.isEmpty()) {
            return List.of();
        }
        List<Long> ids = trips.stream().map(Trip::getId).toList();
        Map<Long, long[]> counts = new HashMap<>();
        for (Object[] row : registrationRepository.countByTripIdsGrouped(ids)) {
            long[] c = counts.computeIfAbsent((Long) row[0], k -> new long[2]);
            RegistrationStatus status = (RegistrationStatus) row[1];
            if (status == RegistrationStatus.CONFIRMED) {
                c[0] = (Long) row[2];
            } else if (status == RegistrationStatus.WAITLISTED) {
                c[1] = (Long) row[2];
            }
        }
        Map<Long, Registration> mine = userId == null ? Map.of()
                : registrationRepository.findActiveForUserAndTrips(userId, ids).stream()
                .collect(Collectors.toMap(r -> r.getTrip().getId(), Function.identity()));
        return trips.stream().map(trip -> {
            long[] c = counts.getOrDefault(trip.getId(), new long[2]);
            Registration reg = mine.get(trip.getId());
            String myStatus = reg == null ? null : reg.getStatus().name();
            Long position = reg == null ? null : waitlistPosition(reg);
            return tripMapper.toResponse(trip, new TripStats(c[0], c[1], myStatus, position), timeService.today());
        }).toList();
    }

    /** Convenience for a single trip. */
    public TripResponse toResponse(Trip trip, Long userId) {
        return toResponses(List.of(trip), userId).get(0);
    }

    /**
     * 1-based FIFO position in the waitlist, or null when the registration is not waitlisted.
     */
    public Long waitlistPosition(Registration registration) {
        if (registration.getStatus() != RegistrationStatus.WAITLISTED) {
            return null;
        }
        return registrationRepository.countWaitlistedAhead(registration.getTrip().getId(),
                registration.getCreatedAt(), registration.getId()) + 1;
    }
}
