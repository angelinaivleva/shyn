package kz.shyn.service;

import kz.shyn.dto.UpdateUserRequest;
import kz.shyn.dto.UserResponse;
import kz.shyn.entity.Role;
import kz.shyn.entity.User;
import kz.shyn.exception.ConflictException;
import kz.shyn.mapper.UserMapper;
import kz.shyn.repository.RegistrationRepository;
import kz.shyn.repository.TripRepository;
import kz.shyn.repository.UserRepository;
import kz.shyn.security.AuthUser;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminServiceTest {
    @Mock UserRepository userRepository;
    @Mock TripRepository tripRepository;
    @Mock RegistrationRepository registrationRepository;
    @Spy UserMapper userMapper = new UserMapper();
    @Mock TimeService timeService;
    @InjectMocks AdminService service;

    private final AuthUser actor = new AuthUser(1L, "admin@shyn.kz", Role.ADMIN);

    private static User user(long id, Role role) {
        User u = new User("u" + id + "@shyn.kz", "hash", "User " + id, role, Instant.parse("2026-12-01T00:00:00Z"));
        ReflectionTestUtils.setField(u, "id", id);
        return u;
    }

    @Test
    @DisplayName("admin cannot block themselves")
    void selfBlock() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(user(1L, Role.ADMIN)));

        assertThatThrownBy(() -> service.updateUser(1L, new UpdateUserRequest(null, true), actor))
                .isInstanceOf(ConflictException.class);
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("admin cannot remove their own admin role")
    void selfDemote() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(user(1L, Role.ADMIN)));

        assertThatThrownBy(() -> service.updateUser(1L, new UpdateUserRequest("HIKER", null), actor))
                .isInstanceOf(ConflictException.class);
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("the last admin cannot be demoted")
    void lastAdminDemote() {
        when(userRepository.findById(2L)).thenReturn(Optional.of(user(2L, Role.ADMIN)));
        when(userRepository.countByRole(Role.ADMIN)).thenReturn(1L);

        assertThatThrownBy(() -> service.updateUser(2L, new UpdateUserRequest("GUIDE", null), actor))
                .isInstanceOf(ConflictException.class).hasMessageContaining("last administrator");
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("admin blocks another user")
    void blockOther() {
        User target = user(5L, Role.HIKER);
        when(userRepository.findById(5L)).thenReturn(Optional.of(target));
        when(userRepository.save(target)).thenReturn(target);

        UserResponse response = service.updateUser(5L, new UpdateUserRequest(null, true), actor);

        assertThat(response.blocked()).isTrue();
        assertThat(target.isBlocked()).isTrue();
        verify(userRepository).save(target);
    }
}
