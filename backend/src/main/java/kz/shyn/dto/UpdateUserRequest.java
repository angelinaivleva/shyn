package kz.shyn.dto;

import jakarta.validation.constraints.Pattern;

public record UpdateUserRequest(
        @Pattern(regexp = "HIKER|GUIDE|ADMIN", message = "must be HIKER, GUIDE or ADMIN") String role,
        Boolean blocked) {
}
