package kz.shyn.service;

import kz.shyn.dto.MyRegistrationResponse;
import kz.shyn.dto.ParticipantResponse;
import kz.shyn.dto.RegistrationResponse;
import kz.shyn.entity.Registration;
import kz.shyn.entity.RegistrationStatus;
import kz.shyn.entity.Trip;
import kz.shyn.entity.User;
import kz.shyn.exception.ConflictException;
import kz.shyn.exception.ForbiddenException;
import kz.shyn.exception.NotFoundException;
import kz.shyn.repository.RegistrationRepository;
import kz.shyn.repository.TripRepository;
import kz.shyn.repository.UserRepository;
import kz.shyn.security.AuthUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Participant management: joining, leaving, the waitlist and its automatic promotion.
 * <p>
 * Concurrency (R9): join, leave and capacity changes first lock the trip row with
 * PESSIMISTIC_WRITE ({@link TripRepository#findByIdForUpdate}). A second transaction on the
 * same trip waits until the first commits, so the "count confirmed, then insert" sequence can
 * never be interleaved and two users can never both take the last seat.
 */
@Service
public class RegistrationService {
    private final RegistrationRepository registrationRepository;
    private final TripRepository tripRepository;
    private final UserRepository userRepository;
    private final TripResponseAssembler assembler;
    private final TimeService timeService;

    public RegistrationService(RegistrationRepository registrationRepository, TripRepository tripRepository,
                               UserRepository userRepository, TripResponseAssembler assembler, TimeService timeService) {
        this.registrationRepository = registrationRepository;
        this.tripRepository = tripRepository;
        this.userRepository = userRepository;
        this.assembler = assembler;
        this.timeService = timeService;
    }

    /**
     * Joins a trip: CONFIRMED if a seat is free (R1), otherwise WAITLISTED at the back of the queue (R2).
     *
     * @param tripId trip to join
     * @param userId joining user
     * @return the created registration with its waitlist position
     * @throws ConflictException for a past trip (R5), the guide's own trip (R6) or a duplicate (R4)
     */
    @Transactional
    public RegistrationResponse join(Long tripId, Long userId) {
        Trip trip = lockTrip(tripId);
        if (trip.getStartDate().isBefore(timeService.today())) {
            throw new ConflictException("This trip has already started; registration is closed");
        }
        if (trip.getGuide().getId().equals(userId)) {
            throw new ConflictException("Guides cannot register for their own trip");
        }
        Registration existing = registrationRepository.findByUserIdAndTripId(userId, tripId).orElse(null);
        if (existing != null && existing.getStatus() != RegistrationStatus.CANCELLED) {
            throw new ConflictException("You are already registered for this trip");
        }
        long confirmed = registrationRepository.countByTripIdAndStatus(tripId, RegistrationStatus.CONFIRMED);
        RegistrationStatus status = confirmed < trip.getMaxParticipants()
                ? RegistrationStatus.CONFIRMED : RegistrationStatus.WAITLISTED;

        Registration registration;
        if (existing != null) {
            // UNIQUE(user_id, trip_id): a cancelled row is reused and re-enters the queue at the back.
            existing.setStatus(status);
            existing.setCreatedAt(timeService.now());
            registration = existing;
        } else {
            User user = userRepository.findById(userId).orElseThrow(() -> new NotFoundException("User not found"));
            registration = new Registration(user, trip, status, timeService.now());
        }
        registration = registrationRepository.saveAndFlush(registration);
        return new RegistrationResponse(registration.getId(), tripId, status.name(),
                assembler.waitlistPosition(registration), registration.getCreatedAt());
    }

    /**
     * Leaves a trip. If the leaving user held a confirmed seat, the earliest waitlisted
     * registration is promoted in the same transaction (R3).
     *
     * @param tripId trip to leave
     * @param userId leaving user
     * @throws NotFoundException when the user has no active registration
     */
    @Transactional
    public void leave(Long tripId, Long userId) {
        Trip trip = lockTrip(tripId);
        Registration registration = registrationRepository.findByUserIdAndTripId(userId, tripId)
                .filter(r -> r.getStatus() != RegistrationStatus.CANCELLED)
                .orElseThrow(() -> new NotFoundException("You are not registered for this trip"));
        boolean wasConfirmed = registration.getStatus() == RegistrationStatus.CONFIRMED;
        registration.setStatus(RegistrationStatus.CANCELLED);
        registrationRepository.saveAndFlush(registration);
        if (wasConfirmed) {
            fillFreeSeats(trip);
        }
    }

    /**
     * Promotes waitlisted registrations (oldest first) while confirmed &lt; capacity.
     * The caller must already hold the trip row lock.
     *
     * @param trip locked trip
     * @return number of promoted registrations
     */
    @Transactional
    public int fillFreeSeats(Trip trip) {
        int promoted = 0;
        long confirmed = registrationRepository.countByTripIdAndStatus(trip.getId(), RegistrationStatus.CONFIRMED);
        while (confirmed < trip.getMaxParticipants()) {
            Registration next = registrationRepository
                    .findFirstByTripIdAndStatusOrderByCreatedAtAscIdAsc(trip.getId(), RegistrationStatus.WAITLISTED)
                    .orElse(null);
            if (next == null) {
                break;
            }
            next.setStatus(RegistrationStatus.CONFIRMED);
            registrationRepository.saveAndFlush(next);
            confirmed++;
            promoted++;
        }
        return promoted;
    }

    /**
     * @param userId current user
     * @return active (confirmed and waitlisted) registrations ordered by trip date
     */
    @Transactional(readOnly = true)
    public List<MyRegistrationResponse> myRegistrations(Long userId) {
        return registrationRepository.findActiveByUser(userId).stream()
                .map(r -> new MyRegistrationResponse(r.getId(), r.getStatus().name(), assembler.waitlistPosition(r),
                        r.getCreatedAt(), assembler.toResponse(r.getTrip(), userId)))
                .toList();
    }

    /**
     * Participant list for the trip's guide or an admin: confirmed first, then the waitlist in FIFO order.
     *
     * @param tripId trip
     * @param actor  current user
     * @return participants
     * @throws ForbiddenException when the actor is neither the trip's guide nor an admin
     */
    @Transactional(readOnly = true)
    public List<ParticipantResponse> participants(Long tripId, AuthUser actor) {
        Trip trip = tripRepository.findById(tripId).orElseThrow(() -> new NotFoundException("Trip not found"));
        if (!actor.isAdmin() && !trip.getGuide().getId().equals(actor.id())) {
            throw new ForbiddenException("Only the trip's guide or an admin can view participants");
        }
        return registrationRepository.findActiveByTrip(tripId).stream()
                .map(r -> new ParticipantResponse(r.getId(), r.getUser().getId(), r.getUser().getDisplayName(),
                        r.getUser().getEmail(), r.getStatus().name(), assembler.waitlistPosition(r), r.getCreatedAt()))
                .toList();
    }

    private Trip lockTrip(Long tripId) {
        return tripRepository.findByIdForUpdate(tripId).orElseThrow(() -> new NotFoundException("Trip not found"));
    }
}
