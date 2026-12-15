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

    @Transactional(readOnly = true)
    public List<MyRegistrationResponse> myRegistrations(Long userId) {
        return registrationRepository.findActiveByUser(userId).stream()
                .map(r -> new MyRegistrationResponse(r.getId(), r.getStatus().name(), assembler.waitlistPosition(r),
                        r.getCreatedAt(), assembler.toResponse(r.getTrip(), userId)))
                .toList();
    }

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
