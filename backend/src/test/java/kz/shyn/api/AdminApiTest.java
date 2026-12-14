package kz.shyn.api;

import kz.shyn.entity.Role;
import kz.shyn.entity.Trip;
import kz.shyn.entity.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import java.util.Map;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AdminApiTest extends ApiTestSupport {
    User admin;
    User guide;
    User hiker;
    String adminToken;

    @BeforeEach
    void setUpUsers() throws Exception {
        admin = createUser("admin@shyn.kz", Role.ADMIN);
        guide = createUser("guide@shyn.kz", Role.GUIDE);
        hiker = createUser("hiker@shyn.kz", Role.HIKER);
        adminToken = login("admin@shyn.kz");
    }

    @Test
    void nonAdminsAreForbidden() throws Exception {
        for (String email : new String[]{"hiker@shyn.kz", "guide@shyn.kz"}) {
            String token = login(email);
            mockMvc.perform(get("/api/admin/users").header("Authorization", bearer(token)))
                    .andExpect(status().isForbidden()).andExpect(jsonPath("$.status").value(403));
            mockMvc.perform(get("/api/admin/stats").header("Authorization", bearer(token)))
                    .andExpect(status().isForbidden());
            mockMvc.perform(patch("/api/admin/users/" + hiker.getId()).header("Authorization", bearer(token))
                            .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("blocked", true))))
                    .andExpect(status().isForbidden());
        }
        mockMvc.perform(get("/api/admin/stats")).andExpect(status().isUnauthorized());
    }

    @Test
    void adminListsUsersPaginated() throws Exception {
        mockMvc.perform(get("/api/admin/users").param("size", "2").header("Authorization", bearer(adminToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(2)))
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.totalPages").value(2))
                .andExpect(jsonPath("$.size").value(2))
                .andExpect(jsonPath("$.page").value(0));

        mockMvc.perform(get("/api/admin/users").param("q", "guide").header("Authorization", bearer(adminToken)))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].email").value("guide@shyn.kz"));
    }

    @Test
    void adminBlocksUser() throws Exception {
        mockMvc.perform(patch("/api/admin/users/" + hiker.getId()).header("Authorization", bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("blocked", true))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.blocked").value(true));

        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", "hiker@shyn.kz", "password", PASSWORD))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Account is blocked"));
    }

    @Test
    void adminCannotBlockOrDemoteSelf() throws Exception {
        mockMvc.perform(patch("/api/admin/users/" + admin.getId()).header("Authorization", bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("blocked", true))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
        mockMvc.perform(patch("/api/admin/users/" + admin.getId()).header("Authorization", bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("role", "HIKER"))))
                .andExpect(status().isConflict());
    }

    @Test
    void adminPromotesHikerToGuide() throws Exception {
        String hikerToken = login("hiker@shyn.kz");
        mockMvc.perform(post("/api/trips").header("Authorization", bearer(hikerToken))
                        .contentType(MediaType.APPLICATION_JSON).content(json(tripBody("Before promotion", 3, 5))))
                .andExpect(status().isForbidden());

        mockMvc.perform(patch("/api/admin/users/" + hiker.getId()).header("Authorization", bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("role", "GUIDE"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("GUIDE"));

        // role is re-read on each request, so the old token now has GUIDE rights
        mockMvc.perform(post("/api/trips").header("Authorization", bearer(hikerToken))
                        .contentType(MediaType.APPLICATION_JSON).content(json(tripBody("After promotion", 3, 5))))
                .andExpect(status().isCreated());
    }

    @Test
    void invalidRoleIs400() throws Exception {
        mockMvc.perform(patch("/api/admin/users/" + hiker.getId()).header("Authorization", bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("role", "SUPERUSER"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("role"));
    }

    @Test
    void statsNumbers() throws Exception {
        createBlockedUser("blocked@shyn.kz", Role.HIKER);
        User hiker2 = createUser("hiker2@shyn.kz", Role.HIKER);
        Trip upcoming = createTrip(guide, 4, 1);
        createTrip(guide, 6, 5);
        createTrip(guide, -5, 5);
        mockMvc.perform(post("/api/trips/" + upcoming.getId() + "/join").header("Authorization", bearer(login("hiker@shyn.kz"))))
                .andExpect(jsonPath("$.status").value("CONFIRMED"));
        mockMvc.perform(post("/api/trips/" + upcoming.getId() + "/join").header("Authorization", bearer(login(hiker2.getEmail()))))
                .andExpect(jsonPath("$.status").value("WAITLISTED"));

        mockMvc.perform(get("/api/admin/stats").header("Authorization", bearer(adminToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalUsers").value(5))
                .andExpect(jsonPath("$.hikers").value(3))
                .andExpect(jsonPath("$.guides").value(1))
                .andExpect(jsonPath("$.admins").value(1))
                .andExpect(jsonPath("$.blockedUsers").value(1))
                .andExpect(jsonPath("$.totalTrips").value(3))
                .andExpect(jsonPath("$.upcomingTrips").value(2))
                .andExpect(jsonPath("$.confirmedRegistrations").value(1))
                .andExpect(jsonPath("$.waitlistedRegistrations").value(1));
    }
}
