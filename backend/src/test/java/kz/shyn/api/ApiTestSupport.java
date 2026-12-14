package kz.shyn.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import kz.shyn.entity.Role;
import kz.shyn.entity.Trip;
import kz.shyn.entity.User;
import kz.shyn.repository.RegistrationRepository;
import kz.shyn.repository.TripRepository;
import kz.shyn.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Shared setup for MockMvc API tests: clean database, user/trip factories, login helper. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
public abstract class ApiTestSupport {
    protected static final String PASSWORD = "Test1234!";
    protected static final ZoneId ALMATY = ZoneId.of("Asia/Almaty");

    @Autowired protected MockMvc mockMvc;
    @Autowired protected ObjectMapper objectMapper;
    @Autowired protected PasswordEncoder passwordEncoder;
    @Autowired protected UserRepository userRepository;
    @Autowired protected TripRepository tripRepository;
    @Autowired protected RegistrationRepository registrationRepository;

    @BeforeEach
    void cleanDatabase() {
        registrationRepository.deleteAll();
        tripRepository.deleteAll();
        userRepository.deleteAll();
    }

    protected static LocalDate today() {
        return LocalDate.now(ALMATY);
    }

    protected User createUser(String email, Role role) {
        return userRepository.save(new User(email, passwordEncoder.encode(PASSWORD), email.split("@")[0], role, Instant.now()));
    }

    protected User createBlockedUser(String email, Role role) {
        User u = new User(email, passwordEncoder.encode(PASSWORD), email.split("@")[0], role, Instant.now());
        u.setBlocked(true);
        return userRepository.save(u);
    }

    protected Trip createTrip(User guide, String title, String region, int difficulty, int daysFromToday, int maxParticipants) {
        Trip trip = new Trip();
        trip.setTitle(title);
        trip.setRegion(region);
        trip.setDescription("Description of " + title);
        trip.setStartDate(today().plusDays(daysFromToday));
        trip.setDifficulty(difficulty);
        trip.setMaxParticipants(maxParticipants);
        trip.setGuide(guide);
        trip.setCreatedAt(Instant.now());
        trip.setUpdatedAt(Instant.now());
        return tripRepository.save(trip);
    }

    protected Trip createTrip(User guide, int daysFromToday, int maxParticipants) {
        return createTrip(guide, "Trip in " + daysFromToday + " days", "Ile-Alatau", 2, daysFromToday, maxParticipants);
    }

    protected String login(String email) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", email, "password", PASSWORD))))
                .andExpect(status().isOk()).andReturn();
        return readJson(result).get("token").asText();
    }

    protected static String bearer(String token) {
        return "Bearer " + token;
    }

    protected String json(Object value) throws Exception {
        return objectMapper.writeValueAsString(value);
    }

    protected JsonNode readJson(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    /** A valid trip request body; tests override single fields to provoke validation errors. */
    protected Map<String, Object> tripBody(String title, int daysFromToday, int maxParticipants) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("title", title);
        body.put("region", "Ile-Alatau");
        body.put("description", "Day hike");
        body.put("startDate", today().plusDays(daysFromToday).toString());
        body.put("difficulty", 3);
        body.put("distanceKm", 12.5);
        body.put("elevationGainM", 900);
        body.put("maxAltitudeM", 3100);
        body.put("maxParticipants", maxParticipants);
        body.put("meetingPoint", "Medeu parking");
        body.put("elevationProfile", "2200,2600,3100,2600,2200");
        return body;
    }
}
