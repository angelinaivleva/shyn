package kz.shyn.security;

import kz.shyn.entity.Role;

public record AuthUser(Long id, String email, Role role) {
    public boolean isAdmin() {
        return role == Role.ADMIN;
    }
}
