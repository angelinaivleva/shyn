package kz.shyn.validation;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

import java.time.LocalDate;
import java.time.ZoneId;

public class FutureOrTodayValidator implements ConstraintValidator<FutureOrToday, LocalDate> {
    static final ZoneId ALMATY = ZoneId.of("Asia/Almaty");

    @Override
    public boolean isValid(LocalDate value, ConstraintValidatorContext context) {
        return value == null || !value.isBefore(LocalDate.now(ALMATY));
    }
}
