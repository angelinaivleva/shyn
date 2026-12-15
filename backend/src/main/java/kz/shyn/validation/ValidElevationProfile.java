package kz.shyn.validation;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

import java.lang.annotation.*;

@Documented
@Constraint(validatedBy = ValidElevationProfileValidator.class)
@Target({ElementType.FIELD, ElementType.PARAMETER, ElementType.RECORD_COMPONENT})
@Retention(RetentionPolicy.RUNTIME)
public @interface ValidElevationProfile {
    String message() default "must be 2-40 comma-separated integers between 0 and 8000";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};
}
