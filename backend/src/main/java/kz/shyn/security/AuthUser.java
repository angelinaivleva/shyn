package kz.shyn.security;

import kz.shyn.entity.Role;

/** Authenticated principal stored in the SecurityContext for the duration of one request. */
public record AuthUser(Long id, String email, Role role) {
    public boolean isAdmin() {
        return role == Role.ADMIN;
    }
}
