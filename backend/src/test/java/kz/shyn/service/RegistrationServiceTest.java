package kz.shyn.service;

import kz.shyn.dto.RegistrationResponse;
import kz.shyn.entity.Registration;
import kz.shyn.entity.RegistrationStatus;
import kz.shyn.entity.Role;
import kz.shyn.entity.Trip;
import kz.shyn.entity.User;
import kz.shyn.exception.ConflictException;
import kz.shyn.exception.ForbiddenException;
import kz.shyn.exception.NotFoundException;
import kz.shyn.repository.RegistrationRepository;
import kz.shyn.repository.TripRepository;
import kz.shyn.repository.UserRepository;
import kz.shyn.security.AuthUser;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RegistrationServiceTest {
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 14);
    private static final Instant NOW = Instant.parse("2026-12-14T05:00:00Z");
    private static final long TRIP_ID = 10L;
    private static final long GUIDE_ID = 1L;
    private static final long HIKER_ID = 2L;

    @Mock RegistrationRepository registrationRepository;
    @Mock TripRepository tripRepository;
    @Mock UserRepository userRepository;
    @Mock TripResponseAssembler assembler;
    @Mock TimeService timeService;
    @InjectMocks RegistrationService service;

    User guide;
    User hiker;
    Trip trip;

    @BeforeEach
    void setUp() {
        guide = user(GUIDE_ID, "guide@shyn.kz", Role.GUIDE);
        hiker = user(HIKER_ID, "hiker@shyn.kz", Role.HIKER);
        trip = new Trip();
        ReflectionTestUtils.setField(trip, "id", TRIP_ID);
        trip.setTitle("Big Almaty Lake");
        trip.setRegion("Ile-Alatau");
        trip.setStartDate(TODAY.plusDays(5));
        trip.setDifficulty(2);
        trip.setMaxParticipants(2);
        trip.setGuide(guide);
    }

    private static User user(long id, String email, Role role) {
        User u = new User(email, "hash", email, role, NOW);
        ReflectionTestUtils.setField(u, "id", id);
        return u;
    }

    private Registration registration(long id, User u, RegistrationStatus status, Instant createdAt) {
        Registration r = new Registration(u, trip, status, createdAt);
        ReflectionTestUtils.setField(r, "id", id);
        return r;
    }

    private void stubLockedFutureTrip() {
        when(tripRepository.findByIdForUpdate(TRIP_ID)).thenReturn(Optional.of(trip));
        when(timeService.today()).thenReturn(TODAY);
    }

    private void stubSaveReturnsArgument() {
        when(registrationRepository.saveAndFlush(any(Registration.class))).thenAnswer(inv -> {
            Registration r = inv.getArgument(0);
            if (r.getId() == null) {
                ReflectionTestUtils.setField(r, "id", 100L);
            }
            return r;
        });
    }

    @Test
    @DisplayName("R1: free seat -> CONFIRMED")
    void r1_freeSeatConfirmed() {
        stubLockedFutureTrip();
        when(timeService.now()).thenReturn(NOW);
        when(registrationRepository.findByUserIdAndTripId(HIKER_ID, TRIP_ID)).thenReturn(Optional.empty());
        when(registrationRepository.countByTripIdAndStatus(TRIP_ID, RegistrationStatus.CONFIRMED)).thenReturn(1L);
        when(userRepository.findById(HIKER_ID)).thenReturn(Optional.of(hiker));
        stubSaveReturnsArgument();
        when(assembler.waitlistPosition(any())).thenReturn(null);

        RegistrationResponse response = service.join(TRIP_ID, HIKER_ID);

        assertThat(response.status()).isEqualTo("CONFIRMED");
        assertThat(response.waitlistPosition()).isNull();
        assertThat(response.tripId()).isEqualTo(TRIP_ID);
    }

    @Test
    @DisplayName("R2: full trip -> WAITLISTED with position from assembler")
    void r2_fullTripWaitlisted() {
        stubLockedFutureTrip();
        when(timeService.now()).thenReturn(NOW);
        when(registrationRepository.findByUserIdAndTripId(HIKER_ID, TRIP_ID)).thenReturn(Optional.empty());
        when(registrationRepository.countByTripIdAndStatus(TRIP_ID, RegistrationStatus.CONFIRMED)).thenReturn(2L);
        when(userRepository.findById(HIKER_ID)).thenReturn(Optional.of(hiker));
        stubSaveReturnsArgument();
        when(assembler.waitlistPosition(any())).thenReturn(3L);

        RegistrationResponse response = service.join(TRIP_ID, HIKER_ID);

        assertThat(response.status()).isEqualTo("WAITLISTED");
        assertThat(response.waitlistPosition()).isEqualTo(3L);
    }

    @Test
    @DisplayName("R3: confirmed participant leaves -> earliest waitlisted is promoted")
    void r3_confirmedLeavePromotesEarliestWaitlisted() {
        Registration mine = registration(50L, hiker, RegistrationStatus.CONFIRMED, NOW);
        Registration waiting = registration(51L, user(3L, "w@shyn.kz", Role.HIKER), RegistrationStatus.WAITLISTED,
                NOW.plusSeconds(10));
        when(tripRepository.findByIdForUpdate(TRIP_ID)).thenReturn(Optional.of(trip));
        when(registrationRepository.findByUserIdAndTripId(HIKER_ID, TRIP_ID)).thenReturn(Optional.of(mine));
        // after cancel: 1 confirmed of 2 seats; after promotion: 2
        when(registrationRepository.countByTripIdAndStatus(TRIP_ID, RegistrationStatus.CONFIRMED)).thenReturn(1L);
        when(registrationRepository.findFirstByTripIdAndStatusOrderByCreatedAtAscIdAsc(TRIP_ID, RegistrationStatus.WAITLISTED))
                .thenReturn(Optional.of(waiting));

        service.leave(TRIP_ID, HIKER_ID);

        assertThat(mine.getStatus()).isEqualTo(RegistrationStatus.CANCELLED);
        assertThat(waiting.getStatus()).isEqualTo(RegistrationStatus.CONFIRMED);
        verify(registrationRepository).findFirstByTripIdAndStatusOrderByCreatedAtAscIdAsc(TRIP_ID, RegistrationStatus.WAITLISTED);
        verify(registrationRepository).saveAndFlush(mine);
        verify(registrationRepository).saveAndFlush(waiting);
    }

    @Test
    @DisplayName("R3b: waitlisted participant leaves -> nobody is promoted")
    void r3b_waitlistedLeaveDoesNotPromote() {
        Registration mine = registration(50L, hiker, RegistrationStatus.WAITLISTED, NOW);
        when(tripRepository.findByIdForUpdate(TRIP_ID)).thenReturn(Optional.of(trip));
        when(registrationRepository.findByUserIdAndTripId(HIKER_ID, TRIP_ID)).thenReturn(Optional.of(mine));

        service.leave(TRIP_ID, HIKER_ID);

        assertThat(mine.getStatus()).isEqualTo(RegistrationStatus.CANCELLED);
        verify(registrationRepository, never()).findFirstByTripIdAndStatusOrderByCreatedAtAscIdAsc(anyLong(), any());
        verify(registrationRepository, never()).countByTripIdAndStatus(anyLong(), any());
    }

    @Test
    @DisplayName("R4: duplicate active registration -> ConflictException")
    void r4_duplicateActiveConflict() {
        stubLockedFutureTrip();
        when(registrationRepository.findByUserIdAndTripId(HIKER_ID, TRIP_ID))
                .thenReturn(Optional.of(registration(50L, hiker, RegistrationStatus.WAITLISTED, NOW)));

        assertThatThrownBy(() -> service.join(TRIP_ID, HIKER_ID))
                .isInstanceOf(ConflictException.class).hasMessageContaining("already registered");
        verify(registrationRepository, never()).saveAndFlush(any());
    }

    @Test
    @DisplayName("R4b: cancelled row is reused on re-join (moves to back of queue)")
    void r4b_cancelledRowReused() {
        Instant later = NOW.plusSeconds(3600);
        Registration cancelled = registration(50L, hiker, RegistrationStatus.CANCELLED, NOW);
        stubLockedFutureTrip();
        when(timeService.now()).thenReturn(later);
        when(registrationRepository.findByUserIdAndTripId(HIKER_ID, TRIP_ID)).thenReturn(Optional.of(cancelled));
        when(registrationRepository.countByTripIdAndStatus(TRIP_ID, RegistrationStatus.CONFIRMED)).thenReturn(0L);
        stubSaveReturnsArgument();

        RegistrationResponse response = service.join(TRIP_ID, HIKER_ID);

        assertThat(response.id()).isEqualTo(50L);
        assertThat(response.status()).isEqualTo("CONFIRMED");
        assertThat(cancelled.getStatus()).isEqualTo(RegistrationStatus.CONFIRMED);
        assertThat(cancelled.getCreatedAt()).isEqualTo(later);
        verify(registrationRepository).saveAndFlush(cancelled);
        verify(userRepository, never()).findById(anyLong());
    }

    @Test
    @DisplayName("R5: past trip -> ConflictException")
    void r5_pastTripConflict() {
        trip.setStartDate(TODAY.minusDays(1));
        stubLockedFutureTrip();

        assertThatThrownBy(() -> service.join(TRIP_ID, HIKER_ID)).isInstanceOf(ConflictException.class);
        verify(registrationRepository, never()).saveAndFlush(any());
    }

    @Test
    @DisplayName("R5: trip starting today is still open")
    void r5_todayIsOpen() {
        trip.setStartDate(TODAY);
        stubLockedFutureTrip();
        when(timeService.now()).thenReturn(NOW);
        when(registrationRepository.findByUserIdAndTripId(HIKER_ID, TRIP_ID)).thenReturn(Optional.empty());
        when(userRepository.findById(HIKER_ID)).thenReturn(Optional.of(hiker));
        stubSaveReturnsArgument();

        assertThat(service.join(TRIP_ID, HIKER_ID).status()).isEqualTo("CONFIRMED");
    }

    @Test
    @DisplayName("R6: guide joins own trip -> ConflictException")
    void r6_ownTripConflict() {
        stubLockedFutureTrip();

        assertThatThrownBy(() -> service.join(TRIP_ID, GUIDE_ID))
                .isInstanceOf(ConflictException.class).hasMessageContaining("own trip");
        verify(registrationRepository, never()).saveAndFlush(any());
    }

    @Test
    @DisplayName("R9: join locks the trip row via findByIdForUpdate, never findById")
    void r9_joinUsesLock() {
        stubLockedFutureTrip();
        when(timeService.now()).thenReturn(NOW);
        when(registrationRepository.findByUserIdAndTripId(HIKER_ID, TRIP_ID)).thenReturn(Optional.empty());
        when(userRepository.findById(HIKER_ID)).thenReturn(Optional.of(hiker));
        stubSaveReturnsArgument();

        service.join(TRIP_ID, HIKER_ID);

        verify(tripRepository).findByIdForUpdate(TRIP_ID);
        verify(tripRepository, never()).findById(anyLong());
    }

    @Test
    @DisplayName("R9: leave locks the trip row via findByIdForUpdate, never findById")
    void r9_leaveUsesLock() {
        when(tripRepository.findByIdForUpdate(TRIP_ID)).thenReturn(Optional.of(trip));
        when(registrationRepository.findByUserIdAndTripId(HIKER_ID, TRIP_ID))
                .thenReturn(Optional.of(registration(50L, hiker, RegistrationStatus.WAITLISTED, NOW)));

        service.leave(TRIP_ID, HIKER_ID);

        verify(tripRepository).findByIdForUpdate(TRIP_ID);
        verify(tripRepository, never()).findById(anyLong());
    }

    @Test
    @DisplayName("leave without a registration -> NotFoundException")
    void leaveWithoutRegistration() {
        when(tripRepository.findByIdForUpdate(TRIP_ID)).thenReturn(Optional.of(trip));
        when(registrationRepository.findByUserIdAndTripId(HIKER_ID, TRIP_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.leave(TRIP_ID, HIKER_ID)).isInstanceOf(NotFoundException.class);
    }

    @Test
    @DisplayName("leave with only a cancelled registration -> NotFoundException")
    void leaveWithCancelledRegistration() {
        when(tripRepository.findByIdForUpdate(TRIP_ID)).thenReturn(Optional.of(trip));
        when(registrationRepository.findByUserIdAndTripId(HIKER_ID, TRIP_ID))
                .thenReturn(Optional.of(registration(50L, hiker, RegistrationStatus.CANCELLED, NOW)));

        assertThatThrownBy(() -> service.leave(TRIP_ID, HIKER_ID)).isInstanceOf(NotFoundException.class);
    }

    @Test
    @DisplayName("participants: another guide -> ForbiddenException")
    void participantsForbiddenForOtherGuide() {
        when(tripRepository.findById(TRIP_ID)).thenReturn(Optional.of(trip));

        assertThatThrownBy(() -> service.participants(TRIP_ID, new AuthUser(99L, "other@shyn.kz", Role.GUIDE)))
                .isInstanceOf(ForbiddenException.class);
        verify(registrationRepository, never()).findActiveByTrip(anyLong());
    }

    @Test
    @DisplayName("participants: admin is allowed")
    void participantsAllowedForAdmin() {
        Registration r = registration(50L, hiker, RegistrationStatus.CONFIRMED, NOW);
        when(tripRepository.findById(TRIP_ID)).thenReturn(Optional.of(trip));
        when(registrationRepository.findActiveByTrip(TRIP_ID)).thenReturn(List.of(r));

        var result = service.participants(TRIP_ID, new AuthUser(77L, "admin@shyn.kz", Role.ADMIN));

        assertThat(result).hasSize(1);
        assertThat(result.get(0).userId()).isEqualTo(HIKER_ID);
        assertThat(result.get(0).status()).isEqualTo("CONFIRMED");
    }

    @Test
    @DisplayName("participants: trip owner is allowed")
    void participantsAllowedForOwner() {
        when(tripRepository.findById(TRIP_ID)).thenReturn(Optional.of(trip));
        when(registrationRepository.findActiveByTrip(TRIP_ID)).thenReturn(List.of());

        assertThat(service.participants(TRIP_ID, new AuthUser(GUIDE_ID, "guide@shyn.kz", Role.GUIDE))).isEmpty();
    }
}
