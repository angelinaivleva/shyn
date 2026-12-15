package kz.shyn.service;

import kz.shyn.dto.AuthResponse;
import kz.shyn.dto.LoginRequest;
import kz.shyn.dto.RegisterRequest;
import kz.shyn.dto.UserResponse;
import kz.shyn.entity.Role;
import kz.shyn.entity.User;
import kz.shyn.exception.ConflictException;
import kz.shyn.exception.NotFoundException;
import kz.shyn.exception.UnauthorizedException;
import kz.shyn.mapper.UserMapper;
import kz.shyn.repository.UserRepository;
import kz.shyn.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final UserMapper userMapper;
    private final TimeService timeService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService,
                       UserMapper userMapper, TimeService timeService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.userMapper = userMapper;
        this.timeService = timeService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.email().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("An account with this email already exists");
        }
        User user = userRepository.save(new User(email, passwordEncoder.encode(request.password()),
                request.displayName(), Role.HIKER, timeService.now()));
        return new AuthResponse(jwtService.generateToken(user), userMapper.toResponse(user));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmailIgnoreCase(request.email())
                .filter(u -> passwordEncoder.matches(request.password(), u.getPasswordHash()))
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));
        if (user.isBlocked()) {
            throw new UnauthorizedException("Account is blocked");
        }
        return new AuthResponse(jwtService.generateToken(user), userMapper.toResponse(user));
    }

    @Transactional(readOnly = true)
    public UserResponse me(Long userId) {
        return userRepository.findById(userId).map(userMapper::toResponse)
                .orElseThrow(() -> new NotFoundException("User not found"));
    }
}
