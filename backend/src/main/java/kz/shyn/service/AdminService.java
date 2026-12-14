package kz.shyn.service;

import kz.shyn.dto.PageResponse;
import kz.shyn.dto.StatsResponse;
import kz.shyn.dto.UpdateUserRequest;
import kz.shyn.dto.UserResponse;
import kz.shyn.entity.RegistrationStatus;
import kz.shyn.entity.Role;
import kz.shyn.entity.User;
import kz.shyn.exception.ConflictException;
import kz.shyn.exception.NotFoundException;
import kz.shyn.mapper.UserMapper;
import kz.shyn.repository.RegistrationRepository;
import kz.shyn.repository.TripRepository;
import kz.shyn.repository.UserRepository;
import kz.shyn.security.AuthUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Administration: user search, role changes, blocking and platform statistics. */
@Service
public class AdminService {
    private final UserRepository userRepository;
    private final TripRepository tripRepository;
    private final RegistrationRepository registrationRepository;
    private final UserMapper userMapper;
    private final TimeService timeService;

    public AdminService(UserRepository userRepository, TripRepository tripRepository,
                        RegistrationRepository registrationRepository, UserMapper userMapper, TimeService timeService) {
        this.userRepository = userRepository;
        this.tripRepository = tripRepository;
        this.registrationRepository = registrationRepository;
        this.userMapper = userMapper;
        this.timeService = timeService;
    }

    /**
     * @param q    optional text matched against email and display name
     * @param page 0-based page
     * @param size page size (max 100)
     * @return page of users ordered by id
     */
    @Transactional(readOnly = true)
    public PageResponse<UserResponse> listUsers(String q, int page, int size) {
        String term = q == null || q.isBlank() ? null : q.trim();
        Page<User> result = userRepository.search(term,
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by("id")));
        return PageResponse.of(result, result.getContent().stream().map(userMapper::toResponse).toList());
    }

    /**
     * Changes a user's role and/or blocked flag. Admins cannot block or demote themselves,
     * and the last admin can never be demoted, so the platform always keeps one administrator.
     *
     * @param id      target user
     * @param request new role and/or blocked flag
     * @param actor   admin performing the change
     * @return updated user
     */
    @Transactional
    public UserResponse updateUser(Long id, UpdateUserRequest request, AuthUser actor) {
        User user = userRepository.findById(id).orElseThrow(() -> new NotFoundException("User not found"));
        boolean self = user.getId().equals(actor.id());
        if (request.role() != null) {
            Role newRole = Role.valueOf(request.role());
            if (user.getRole() == Role.ADMIN && newRole != Role.ADMIN) {
                if (self) {
                    throw new ConflictException("You cannot remove your own admin role");
                }
                if (userRepository.countByRole(Role.ADMIN) <= 1) {
                    throw new ConflictException("The last administrator cannot be demoted");
                }
            }
            user.setRole(newRole);
        }
        if (request.blocked() != null) {
            if (self && request.blocked()) {
                throw new ConflictException("You cannot block your own account");
            }
            user.setBlocked(request.blocked());
        }
        return userMapper.toResponse(userRepository.save(user));
    }

    /** @return platform-wide counters for the admin dashboard */
    @Transactional(readOnly = true)
    public StatsResponse stats() {
        return new StatsResponse(userRepository.count(), userRepository.countByRole(Role.HIKER),
                userRepository.countByRole(Role.GUIDE), userRepository.countByRole(Role.ADMIN),
                userRepository.countByBlockedTrue(), tripRepository.count(),
                tripRepository.countByStartDateGreaterThanEqual(timeService.today()),
                registrationRepository.countByStatus(RegistrationStatus.CONFIRMED),
                registrationRepository.countByStatus(RegistrationStatus.WAITLISTED));
    }
}
