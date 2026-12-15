package kz.shyn.validation;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

import java.lang.annotation.*;

@Documented
@Constraint(validatedBy = FutureOrTodayValidator.class)
@Target({ElementType.FIELD, ElementType.PARAMETER, ElementType.RECORD_COMPONENT})
@Retention(RetentionPolicy.RUNTIME)
public @interface FutureOrToday {
    String message() default "must be today or a future date";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};
}
