package kz.shyn.service;

import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;

/**
 * Single source of "now". Timestamps are stored in UTC; calendar days (trip dates)
 * are evaluated in the Asia/Almaty time zone where the trips take place.
 */
@Service
public class TimeService {
    public static final ZoneId ALMATY = ZoneId.of("Asia/Almaty");
    private final Clock clock;

    public TimeService(Clock clock) {
        this.clock = clock;
    }

    /**
     * @return current instant (UTC), truncated to microseconds because PostgreSQL and H2 store
     * timestamps with microsecond precision; this keeps in-memory and stored values identical,
     * which matters for the FIFO waitlist comparison.
     */
    public Instant now() {
        return clock.instant().truncatedTo(ChronoUnit.MICROS);
    }

    /** @return today's date in Almaty */
    public LocalDate today() {
        return LocalDate.now(clock.withZone(ALMATY));
    }
}
