package kz.shyn.api;

import kz.shyn.entity.Role;
import kz.shyn.entity.User;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import java.util.Map;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AuthApiTest extends ApiTestSupport {

    @Test
    void registerCreatesHikerEvenIfRoleAdminIsSent() throws Exception {
        mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", "New@Shyn.kz", "password", "Secret123", "displayName", "Newbie",
                                "role", "ADMIN"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token", not(emptyOrNullString())))
                .andExpect(jsonPath("$.user.role").value("HIKER"))
                .andExpect(jsonPath("$.user.email").value("new@shyn.kz"));
    }

    @Test
    void duplicateEmailIs409() throws Exception {
        createUser("taken@shyn.kz", Role.HIKER);
        mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", "TAKEN@shyn.kz", "password", "Secret123", "displayName", "Dup"))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
    }

    @Test
    void weakPasswordIs400WithFieldError() throws Exception {
        mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", "weak@shyn.kz", "password", "abcdefgh", "displayName", "Weak"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("password")));
    }

    @Test
    void loginOk() throws Exception {
        createUser("hiker@shyn.kz", Role.HIKER);
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", "hiker@shyn.kz", "password", PASSWORD))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token", not(emptyOrNullString())))
                .andExpect(jsonPath("$.user.email").value("hiker@shyn.kz"))
                .andExpect(jsonPath("$.user.role").value("HIKER"));
    }

    @Test
    void wrongPasswordIs401WithErrorSchema() throws Exception {
        createUser("hiker@shyn.kz", Role.HIKER);
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", "hiker@shyn.kz", "password", "Wrong1234!"))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.timestamp").exists())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.error").value("Unauthorized"))
                .andExpect(jsonPath("$.message").value("Invalid email or password"))
                .andExpect(jsonPath("$.path").value("/api/auth/login"))
                .andExpect(jsonPath("$.fieldErrors").isArray());
    }

    @Test
    void blockedUserCannotLogin() throws Exception {
        createBlockedUser("blocked@shyn.kz", Role.HIKER);
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", "blocked@shyn.kz", "password", PASSWORD))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Account is blocked"));
    }

    @Test
    void blockedUsersExistingTokenIsRejected() throws Exception {
        User user = createUser("soon@shyn.kz", Role.HIKER);
        String token = login("soon@shyn.kz");
        mockMvc.perform(get("/api/auth/me").header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("soon@shyn.kz"));

        user.setBlocked(true);
        userRepository.save(user);

        mockMvc.perform(get("/api/auth/me").header("Authorization", bearer(token)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void meWithoutTokenIs401() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.path").value("/api/auth/me"));
    }
}
