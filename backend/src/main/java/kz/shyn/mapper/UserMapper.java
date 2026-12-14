package kz.shyn.mapper;

import kz.shyn.dto.UserResponse;
import kz.shyn.entity.User;
import org.springframework.stereotype.Component;

@Component
public class UserMapper {
    public UserResponse toResponse(User user) {
        return new UserResponse(user.getId(), user.getEmail(), user.getDisplayName(), user.getRole().name(),
                user.isBlocked(), user.getCreatedAt());
    }
}
