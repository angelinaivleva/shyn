package kz.shyn.service;

import kz.shyn.dto.TripRequest;
import kz.shyn.entity.RegistrationStatus;
import kz.shyn.entity.Role;
import kz.shyn.entity.Trip;
import kz.shyn.entity.User;
import kz.shyn.exception.ConflictException;
import kz.shyn.exception.ForbiddenException;
import kz.shyn.exception.UnauthorizedException;
import kz.shyn.mapper.TripMapper;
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
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TripServiceTest {
    private static final long TRIP_ID = 10L;
    private static final Instant NOW = Instant.parse("2026-12-14T05:00:00Z");

    @Mock TripRepository tripRepository;
    @Mock UserRepository userRepository;
    @Mock RegistrationRepository registrationRepository;
    @Mock RegistrationService registrationService;
    @Mock TripResponseAssembler assembler;
    @Mock TripMapper tripMapper;
    @Mock TimeService timeService;
    @InjectMocks TripService service;

    Trip trip;
    AuthUser owner = new AuthUser(1L, "guide@shyn.kz", Role.GUIDE);
    AuthUser otherGuide = new AuthUser(2L, "other@shyn.kz", Role.GUIDE);
    AuthUser admin = new AuthUser(3L, "admin@shyn.kz", Role.ADMIN);

    @BeforeEach
    void setUp() {
        User guide = new User("guide@shyn.kz", "hash", "Guide", Role.GUIDE, NOW);
        ReflectionTestUtils.setField(guide, "id", 1L);
        trip = new Trip();
        ReflectionTestUtils.setField(trip, "id", TRIP_ID);
        trip.setGuide(guide);
        trip.setMaxParticipants(5);
        trip.setStartDate(LocalDate.of(2027, 1, 10));
    }

    private static TripRequest request(int maxParticipants) {
        return new TripRequest("Kok-Zhailau", "Ile-Alatau", null, LocalDate.of(2027, 1, 10), 2,
                null, null, null, maxParticipants, null, null);
    }

    @Test
    @DisplayName("R8: capacity below confirmed count -> ConflictException with descriptive message")
    void r8_capacityBelowConfirmed() {
        when(tripRepository.findByIdForUpdate(TRIP_ID)).thenReturn(Optional.of(trip));
        when(registrationRepository.countByTripIdAndStatus(TRIP_ID, RegistrationStatus.CONFIRMED)).thenReturn(4L);

        assertThatThrownBy(() -> service.update(TRIP_ID, request(3), owner))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("3").hasMessageContaining("4").hasMessageContaining("confirmed");
        verify(tripMapper, never()).apply(any(), any());
        verify(tripRepository, never()).saveAndFlush(any());
    }

    @Test
    @DisplayName("update by non-owner -> ForbiddenException")
    void updateByNonOwner() {
        when(tripRepository.findByIdForUpdate(TRIP_ID)).thenReturn(Optional.of(trip));

        assertThatThrownBy(() -> service.update(TRIP_ID, request(5), otherGuide)).isInstanceOf(ForbiddenException.class);
        verify(tripRepository, never()).saveAndFlush(any());
    }

    @Test
    @DisplayName("raising capacity promotes the waitlist via fillFreeSeats")
    void raisingCapacityFillsSeats() {
        when(tripRepository.findByIdForUpdate(TRIP_ID)).thenReturn(Optional.of(trip));
        when(registrationRepository.countByTripIdAndStatus(TRIP_ID, RegistrationStatus.CONFIRMED)).thenReturn(5L);
        when(timeService.now()).thenReturn(NOW);

        service.update(TRIP_ID, request(8), owner);

        verify(tripMapper).apply(any(TripRequest.class), eq(trip));
        verify(tripRepository).saveAndFlush(trip);
        verify(registrationService).fillFreeSeats(trip);
    }

    @Test
    @DisplayName("delete by non-owner guide -> ForbiddenException")
    void deleteByNonOwner() {
        when(tripRepository.findById(TRIP_ID)).thenReturn(Optional.of(trip));

        assertThatThrownBy(() -> service.delete(TRIP_ID, otherGuide)).isInstanceOf(ForbiddenException.class);
        verify(tripRepository, never()).delete(any(Trip.class));
    }

    @Test
    @DisplayName("admin can delete any trip")
    void adminDeletesAny() {
        when(tripRepository.findById(TRIP_ID)).thenReturn(Optional.of(trip));

        service.delete(TRIP_ID, admin);

        verify(tripRepository).delete(trip);
    }

    @Test
    @DisplayName("search mine=true while anonymous -> UnauthorizedException")
    void searchMineAnonymous() {
        var query = new TripService.TripQuery(null, null, null, null, true, false, null, 0, 12);

        assertThatThrownBy(() -> service.search(query, null)).isInstanceOf(UnauthorizedException.class);
        verifyNoInteractions(tripRepository);
    }
}
