package kz.shyn.api;

import kz.shyn.entity.Registration;
import kz.shyn.entity.RegistrationStatus;
import kz.shyn.entity.Role;
import kz.shyn.entity.Trip;
import kz.shyn.entity.User;
import kz.shyn.service.RegistrationService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.*;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class RegistrationApiTest extends ApiTestSupport {
    @Autowired RegistrationService registrationService;

    @Test
    void capacityBoundaryWaitlistAndPromotion() throws Exception {
        User guide = createUser("guide@shyn.kz", Role.GUIDE);
        Trip trip = createTrip(guide, 5, 2);
        String guideToken = login("guide@shyn.kz");
        String[] tokens = new String[3];
        for (int i = 0; i < 3; i++) {
            createUser("h" + i + "@shyn.kz", Role.HIKER);
            tokens[i] = login("h" + i + "@shyn.kz");
        }
        String joinUrl = "/api/trips/" + trip.getId() + "/join";

        mockMvc.perform(post(joinUrl).header("Authorization", bearer(tokens[0])))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("CONFIRMED"));
        mockMvc.perform(post(joinUrl).header("Authorization", bearer(tokens[1])))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("CONFIRMED"));
        mockMvc.perform(post(joinUrl).header("Authorization", bearer(tokens[2])))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("WAITLISTED"))
                .andExpect(jsonPath("$.waitlistPosition").value(1));

        // duplicate join -> 409
        mockMvc.perform(post(joinUrl).header("Authorization", bearer(tokens[2])))
                .andExpect(status().isConflict());

        mockMvc.perform(get("/api/trips/" + trip.getId()))
                .andExpect(jsonPath("$.confirmedCount").value(2))
                .andExpect(jsonPath("$.waitlistCount").value(1))
                .andExpect(jsonPath("$.full").value(true));

        mockMvc.perform(get("/api/me/registrations").header("Authorization", bearer(tokens[2])))
                .andExpect(jsonPath("$[0].status").value("WAITLISTED"))
                .andExpect(jsonPath("$[0].waitlistPosition").value(1));

        // first leaves -> third is promoted
        mockMvc.perform(post("/api/trips/" + trip.getId() + "/leave").header("Authorization", bearer(tokens[0])))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/me/registrations").header("Authorization", bearer(tokens[2])))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].status").value("CONFIRMED"))
                .andExpect(jsonPath("$[0].waitlistPosition").doesNotExist())
                .andExpect(jsonPath("$[0].trip.id").value(trip.getId()));

        mockMvc.perform(get("/api/me/registrations").header("Authorization", bearer(tokens[0])))
                .andExpect(jsonPath("$", hasSize(0)));

        mockMvc.perform(get("/api/trips/" + trip.getId() + "/participants").header("Authorization", bearer(guideToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[*].status", org.hamcrest.Matchers.everyItem(org.hamcrest.Matchers.is("CONFIRMED"))))
                .andExpect(jsonPath("$[*].email", org.hamcrest.Matchers.containsInAnyOrder("h1@shyn.kz", "h2@shyn.kz")));

        // leaving again -> 404
        mockMvc.perform(post("/api/trips/" + trip.getId() + "/leave").header("Authorization", bearer(tokens[0])))
                .andExpect(status().isNotFound());
    }

    @Test
    void hikerCannotSeeParticipants() throws Exception {
        User guide = createUser("guide@shyn.kz", Role.GUIDE);
        Trip trip = createTrip(guide, 5, 2);
        createUser("hiker@shyn.kz", Role.HIKER);
        mockMvc.perform(get("/api/trips/" + trip.getId() + "/participants")
                        .header("Authorization", bearer(login("hiker@shyn.kz"))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void guideCannotJoinOwnTripAndPastTripIsClosed() throws Exception {
        User guide = createUser("guide@shyn.kz", Role.GUIDE);
        Trip own = createTrip(guide, 5, 2);
        Trip past = createTrip(guide, -2, 2);
        createUser("hiker@shyn.kz", Role.HIKER);
        mockMvc.perform(post("/api/trips/" + own.getId() + "/join").header("Authorization", bearer(login("guide@shyn.kz"))))
                .andExpect(status().isConflict());
        mockMvc.perform(post("/api/trips/" + past.getId() + "/join").header("Authorization", bearer(login("hiker@shyn.kz"))))
                .andExpect(status().isConflict());
    }

    @Test
    void concurrentJoinsNeverOverbook() throws Exception {
        User guide = createUser("guide@shyn.kz", Role.GUIDE);
        Trip trip = createTrip(guide, 5, 1);
        int threads = 8;
        List<Long> hikerIds = new ArrayList<>();
        for (int i = 0; i < threads; i++) {
            hikerIds.add(createUser("c" + i + "@shyn.kz", Role.HIKER).getId());
        }

        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch ready = new CountDownLatch(threads);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<String>> futures = new ArrayList<>();
        try {
            for (Long hikerId : hikerIds) {
                futures.add(pool.submit(() -> {
                    ready.countDown();
                    start.await();
                    return registrationService.join(trip.getId(), hikerId).status();
                }));
            }
            assertThat(ready.await(10, TimeUnit.SECONDS)).isTrue();
            start.countDown();
            List<String> statuses = new ArrayList<>();
            for (Future<String> f : futures) {
                statuses.add(f.get(30, TimeUnit.SECONDS));
            }
            assertThat(statuses).filteredOn("CONFIRMED"::equals).hasSize(1);
            assertThat(statuses).filteredOn("WAITLISTED"::equals).hasSize(7);
        } finally {
            pool.shutdownNow();
        }

        List<Registration> rows = registrationRepository.findAll();
        assertThat(rows).hasSize(threads);
        assertThat(rows).filteredOn(r -> r.getStatus() == RegistrationStatus.CONFIRMED).hasSize(1);
        assertThat(rows).filteredOn(r -> r.getStatus() == RegistrationStatus.WAITLISTED).hasSize(7);
        assertThat(registrationRepository.countByTripIdAndStatus(trip.getId(), RegistrationStatus.CONFIRMED)).isEqualTo(1);
    }
}
