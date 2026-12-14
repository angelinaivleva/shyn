package kz.shyn.config;

import kz.shyn.entity.*;
import kz.shyn.repository.RegistrationRepository;
import kz.shyn.repository.TripRepository;
import kz.shyn.repository.UserRepository;
import kz.shyn.service.TimeService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/**
 * Idempotent demo data. Users are created with the application's own PasswordEncoder, so the
 * evaluation logins always work. Trip dates are relative to "today" so upcoming trips stay
 * upcoming. Runs only when the admin account does not exist yet. All people are fictional.
 */
@Component
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true", matchIfMissing = true)
public class DataSeeder implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);
    private static final String PASSWORD = "Test1234!";

    private final UserRepository users;
    private final TripRepository trips;
    private final RegistrationRepository registrations;
    private final PasswordEncoder encoder;
    private final TimeService time;

    public DataSeeder(UserRepository users, TripRepository trips, RegistrationRepository registrations,
                      PasswordEncoder encoder, TimeService time) {
        this.users = users;
        this.trips = trips;
        this.registrations = registrations;
        this.encoder = encoder;
        this.time = time;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (users.existsByEmailIgnoreCase("admin@shyn.kz")) {
            return;
        }
        String hash = encoder.encode(PASSWORD);
        Instant now = time.now();
        users.save(new User("admin@shyn.kz", hash, "Saule Nurlanova", Role.ADMIN, now));
        User guide = users.save(new User("guide@shyn.kz", hash, "Daniyar Seitkali", Role.GUIDE, now));
        User guide2 = users.save(new User("aigerim@shyn.kz", hash, "Aigerim Tulegenova", Role.GUIDE, now));
        User hiker = users.save(new User("hiker@shyn.kz", hash, "Aruzhan Bekova", Role.HIKER, now));
        User timur = users.save(new User("timur@shyn.kz", hash, "Timur Abenov", Role.HIKER, now));
        User madina = users.save(new User("madina@shyn.kz", hash, "Madina Omarova", Role.HIKER, now));
        User yerlan = users.save(new User("yerlan@shyn.kz", hash, "Yerlan Kassym", Role.HIKER, now));

        Trip bigLake = trip(guide, "Big Almaty Lake", "Ile-Alatau", 2, "12.0", 650, 2511, 12, 5,
                "Sayran bus station", "1600,1750,1900,2100,2250,2400,2511,2450",
                "A turquoise reservoir in the Ile-Alatau gorge. Gentle road climb, observatory viewpoint, back by evening.");
        Trip kokZhailau = trip(guide2, "Kok-Zhailau", "Ile-Alatau", 2, "14.5", 900, 1700, 15, 8,
                "Prosveshchenets sanatorium", "1250,1400,1550,1650,1700,1680,1600",
                "The 'green pasture' plateau between Butakovka and Kim-Asar. Meadows, apple trees and wide views of the city.");
        Trip furmanov = trip(guide, "Furmanov Peak", "Medeu", 3, "11.0", 1100, 3053, 8, 12,
                "Medeu skating rink, lower parking", "1700,2000,2300,2600,2850,3053,2800",
                "A steep classic above Medeu with views over Shymbulak and the Talgar massif.");
        Trip butakovka = trip(guide2, "Butakovka Waterfall", "Medeu", 1, "7.0", 400, 1850, 20, 3,
                "Butakovka village, last bus stop", "1450,1550,1650,1750,1850,1800",
                "Short forest walk to a cold waterfall. Good first hike, families welcome.");
        Trip kolsai = trip(guide, "Kolsai Lakes", "Kolsai", 3, "16.5", 820, 2850, 10, 20,
                "Saty village guesthouse", "1800,2100,2250,2500,2700,2850,2600,2400",
                "Two-day trip: first to third Kolsai lake through spruce forest. Overnight in Saty.");
        Trip charyn = trip(guide2, "Charyn Canyon", "Charyn", 2, "9.0", 300, 1300, 14, 15,
                "Charyn visitor centre", "1200,1150,1050,1000,1080,1200,1300",
                "Walk the Valley of Castles to the Charyn river. Red sandstone walls, dry heat even in autumn.");
        Trip shymbulak = trip(guide, "Shymbulak to Talgar Saddle", "Medeu", 2, "8.0", 700, 3200, 12, 2,
                "Shymbulak lower gondola station", "2200,2450,2700,2950,3100,3200",
                "Ride up, then hike the final ridge to the saddle under the Komsomol peak.");
        Trip talgar = trip(guide2, "Talgar Pass", "Talgar", 4, "13.0", 1300, 3163, 6, 25,
                "Talgar town square", "1900,2200,2500,2800,3000,3163,2950",
                "Long alpine day to the pass with scree and snowfields. Previous high-altitude experience required.");
        Trip ayusai = trip(guide, "Ayusai Gorge", "Ile-Alatau", 1, "6.5", 350, 1700, 16, -10,
                "Ayusai ranger post", "1350,1450,1550,1650,1700",
                "Easy trail along the Ayusai stream to a small waterfall.");
        Trip prohodnoye = trip(guide2, "Prohodnoye Gorge", "Ile-Alatau", 3, "18.0", 1000, 2600, 10, -20,
                "Alma-Arasan hot springs", "1700,1900,2100,2300,2600,2400",
                "Through the gorge to the Alma-Arasan valley and the old hot springs.");
        Trip bigPeak = trip(guide, "Big Almaty Peak", "Ile-Alatau", 5, "15.0", 1700, 3681, 4, 30,
                "Big Almaty Lake dam", "2500,2800,3100,3300,3500,3681,3400",
                "Hard ascent to the pyramid above the lake. Scrambling on the summit ridge; helmet required.");
        Trip kimAsar = trip(guide2, "Kim-Asar", "Medeu", 2, "10.0", 750, 2300, 3, 6,
                "Kim-Asar gorge entrance", "1500,1700,1900,2100,2300,2200",
                "Pine forest gorge leading to Kok-Zhailau. Small group, slow pace, photography stops.");

        // Full trips with waitlists: Big Almaty Peak (4 seats) and Kim-Asar (3 seats).
        seed(hiker, bigPeak, RegistrationStatus.CONFIRMED, 1);
        seed(timur, bigPeak, RegistrationStatus.CONFIRMED, 2);
        seed(madina, bigPeak, RegistrationStatus.CONFIRMED, 3);
        seed(guide2, bigPeak, RegistrationStatus.CONFIRMED, 4);
        seed(yerlan, bigPeak, RegistrationStatus.WAITLISTED, 5);
        seed(timur, kimAsar, RegistrationStatus.CONFIRMED, 1);
        seed(madina, kimAsar, RegistrationStatus.CONFIRMED, 2);
        seed(yerlan, kimAsar, RegistrationStatus.CONFIRMED, 3);
        seed(guide, kimAsar, RegistrationStatus.WAITLISTED, 4);
        // Ordinary registrations.
        seed(hiker, kolsai, RegistrationStatus.CONFIRMED, 1);
        seed(timur, kolsai, RegistrationStatus.CONFIRMED, 2);
        seed(madina, bigLake, RegistrationStatus.CONFIRMED, 1);
        seed(yerlan, charyn, RegistrationStatus.CONFIRMED, 1);
        seed(hiker, charyn, RegistrationStatus.CONFIRMED, 2);
        seed(timur, talgar, RegistrationStatus.CONFIRMED, 1);
        seed(madina, furmanov, RegistrationStatus.CONFIRMED, 1);
        seed(hiker, ayusai, RegistrationStatus.CONFIRMED, 1);
        seed(timur, prohodnoye, RegistrationStatus.CONFIRMED, 1);
        seed(madina, prohodnoye, RegistrationStatus.CONFIRMED, 2);
        seed(yerlan, shymbulak, RegistrationStatus.CONFIRMED, 1);
        seed(madina, kokZhailau, RegistrationStatus.CONFIRMED, 1);
        seed(yerlan, butakovka, RegistrationStatus.CONFIRMED, 1);
        log.info("Seeded {} users, {} trips, {} registrations", users.count(), trips.count(), registrations.count());
    }

    private Trip trip(User guide, String title, String region, int difficulty, String distance, int gain, int maxAlt,
                      int capacity, int dayOffset, String meetingPoint, String profile, String description) {
        Trip t = new Trip();
        t.setGuide(guide);
        t.setTitle(title);
        t.setRegion(region);
        t.setDifficulty(difficulty);
        t.setDistanceKm(new BigDecimal(distance));
        t.setElevationGainM(gain);
        t.setMaxAltitudeM(maxAlt);
        t.setMaxParticipants(capacity);
        LocalDate date = time.today().plusDays(dayOffset);
        t.setStartDate(date);
        t.setMeetingPoint(meetingPoint);
        t.setElevationProfile(profile);
        t.setDescription(description);
        t.setCreatedAt(time.now());
        t.setUpdatedAt(time.now());
        return trips.save(t);
    }

    /** Registrations get increasing timestamps so the waitlist order is deterministic. */
    private void seed(User user, Trip trip, RegistrationStatus status, int order) {
        registrations.save(new Registration(user, trip, status, time.now().minusSeconds(3600L * (100 - order))));
    }
}
