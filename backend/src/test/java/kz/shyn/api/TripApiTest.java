package kz.shyn.api;

import kz.shyn.entity.Role;
import kz.shyn.entity.Trip;
import kz.shyn.entity.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import java.util.Map;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class TripApiTest extends ApiTestSupport {
    User guide;
    String guideToken;

    @BeforeEach
    void setUpGuide() throws Exception {
        guide = createUser("guide@shyn.kz", Role.GUIDE);
        guideToken = login("guide@shyn.kz");
    }

    @Test
    void guideCrudLifecycle() throws Exception {
        String body = json(tripBody("Big Almaty Lake", 7, 10));
        var created = mockMvc.perform(post("/api/trips").header("Authorization", bearer(guideToken))
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Big Almaty Lake"))
                .andExpect(jsonPath("$.guide.id").value(guide.getId()))
                .andExpect(jsonPath("$.elevationProfile", contains(2200, 2600, 3100, 2600, 2200)))
                .andExpect(jsonPath("$.confirmedCount").value(0))
                .andExpect(jsonPath("$.availableSeats").value(10))
                .andReturn();
        long id = readJson(created).get("id").asLong();

        mockMvc.perform(get("/api/trips/" + id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id))
                .andExpect(jsonPath("$.past").value(false));

        Map<String, Object> update = tripBody("Big Almaty Lake (updated)", 8, 12);
        mockMvc.perform(put("/api/trips/" + id).header("Authorization", bearer(guideToken))
                        .contentType(MediaType.APPLICATION_JSON).content(json(update)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Big Almaty Lake (updated)"))
                .andExpect(jsonPath("$.maxParticipants").value(12));

        mockMvc.perform(delete("/api/trips/" + id).header("Authorization", bearer(guideToken)))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/trips/" + id))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void hikerCannotCreateTrip() throws Exception {
        createUser("hiker@shyn.kz", Role.HIKER);
        String hikerToken = login("hiker@shyn.kz");
        mockMvc.perform(post("/api/trips").header("Authorization", bearer(hikerToken))
                        .contentType(MediaType.APPLICATION_JSON).content(json(tripBody("Hiker trip", 3, 5))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void anonymousCannotCreateTrip() throws Exception {
        mockMvc.perform(post("/api/trips").contentType(MediaType.APPLICATION_JSON)
                        .content(json(tripBody("Anon trip", 3, 5))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void guideCannotEditOrDeleteAnotherGuidesTrip() throws Exception {
        User other = createUser("other@shyn.kz", Role.GUIDE);
        Trip trip = createTrip(other, 5, 10);
        mockMvc.perform(put("/api/trips/" + trip.getId()).header("Authorization", bearer(guideToken))
                        .contentType(MediaType.APPLICATION_JSON).content(json(tripBody("Hijacked", 5, 10))))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/trips/" + trip.getId()).header("Authorization", bearer(guideToken)))
                .andExpect(status().isForbidden());
    }

    @Test
    void validationErrorsReturnFieldErrors() throws Exception {
        Map<String, Object> body = tripBody("", -1, 10);
        body.put("elevationProfile", "abc");
        mockMvc.perform(post("/api/trips").header("Authorization", bearer(guideToken))
                        .contentType(MediaType.APPLICATION_JSON).content(json(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("Validation failed"))
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItems("title", "startDate", "elevationProfile")));
    }

    @Test
    void searchFiltersAndPaginationEnvelope() throws Exception {
        createTrip(guide, "Kolsai Lakes", "Kolsai", 2, 1, 10);
        createTrip(guide, "Peak Furmanov", "Ile-Alatau", 3, 2, 10);
        createTrip(guide, "Charyn Canyon", "Charyn", 1, 3, 10);
        createTrip(guide, "Talgar Peak", "Ile-Alatau", 5, 4, 10);
        createTrip(guide, "Butakovka Waterfall", "Ile-Alatau", 1, 5, 10);

        mockMvc.perform(get("/api/trips").param("size", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(2)))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(2))
                .andExpect(jsonPath("$.totalElements").value(5))
                .andExpect(jsonPath("$.totalPages").value(3))
                .andExpect(jsonPath("$.content[0].title").value("Kolsai Lakes"));

        mockMvc.perform(get("/api/trips").param("size", "2").param("page", "2"))
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.content[0].title").value("Butakovka Waterfall"));

        mockMvc.perform(get("/api/trips").param("q", "peak"))
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content[*].title", containsInAnyOrder("Peak Furmanov", "Talgar Peak")));

        mockMvc.perform(get("/api/trips").param("region", "ile-alatau"))
                .andExpect(jsonPath("$.totalElements").value(3));

        mockMvc.perform(get("/api/trips").param("difficulty", "1"))
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content[*].title", containsInAnyOrder("Charyn Canyon", "Butakovka Waterfall")));

        mockMvc.perform(get("/api/trips").param("region", "Ile-Alatau").param("difficulty", "5"))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].title").value("Talgar Peak"));
    }

    @Test
    void pastTripsHiddenByDefault() throws Exception {
        createTrip(guide, "Old trip", "Ile-Alatau", 2, -3, 10);
        createTrip(guide, "Future trip", "Ile-Alatau", 2, 3, 10);

        mockMvc.perform(get("/api/trips"))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].title").value("Future trip"));

        mockMvc.perform(get("/api/trips").param("includePast", "true"))
                .andExpect(jsonPath("$.totalElements").value(2));

        mockMvc.perform(get("/api/trips").param("mine", "true").header("Authorization", bearer(guideToken)))
                .andExpect(jsonPath("$.totalElements").value(2));
    }

    @Test
    void mineWithoutLoginIs401() throws Exception {
        mockMvc.perform(get("/api/trips").param("mine", "true"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void r8ReducingCapacityBelowConfirmedIs409() throws Exception {
        Trip trip = createTrip(guide, 5, 3);
        for (int i = 1; i <= 2; i++) {
            createUser("h" + i + "@shyn.kz", Role.HIKER);
            mockMvc.perform(post("/api/trips/" + trip.getId() + "/join")
                            .header("Authorization", bearer(login("h" + i + "@shyn.kz"))))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.status").value("CONFIRMED"));
        }

        mockMvc.perform(put("/api/trips/" + trip.getId()).header("Authorization", bearer(guideToken))
                        .contentType(MediaType.APPLICATION_JSON).content(json(tripBody("Shrunk", 5, 1))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message", containsString("2 participants are already confirmed")));

        // exactly the confirmed count is allowed
        mockMvc.perform(put("/api/trips/" + trip.getId()).header("Authorization", bearer(guideToken))
                        .contentType(MediaType.APPLICATION_JSON).content(json(tripBody("Exact", 5, 2))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.full").value(true));
    }
}
