package kz.shyn.dto;

import jakarta.validation.constraints.*;
import kz.shyn.validation.FutureOrToday;
import kz.shyn.validation.ValidElevationProfile;

import java.math.BigDecimal;
import java.time.LocalDate;

public record TripRequest(
        @NotBlank @Size(min = 3, max = 120) String title,
        @NotBlank @Size(max = 60) String region,
        @Size(max = 2000) String description,
        @NotNull @FutureOrToday LocalDate startDate,
        @NotNull @Min(1) @Max(5) Integer difficulty,
        @DecimalMin("0.0") @DecimalMax("200.0") BigDecimal distanceKm,
        @Min(0) @Max(9000) Integer elevationGainM,
        @Min(0) @Max(8000) Integer maxAltitudeM,
        @NotNull @Min(1) @Max(100) Integer maxParticipants,
        @Size(max = 200) String meetingPoint,
        @ValidElevationProfile String elevationProfile) {
}
