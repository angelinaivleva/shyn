package kz.shyn.validation;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

public class ValidElevationProfileValidator implements ConstraintValidator<ValidElevationProfile, String> {
    @Override
    public boolean isValid(String value, ConstraintValidatorContext context) {
        if (value == null || value.isBlank()) {
            return true;
        }
        String[] parts = value.split(",");
        if (parts.length < 2 || parts.length > 40) {
            return false;
        }
        for (String part : parts) {
            String p = part.trim();
            if (!p.matches("\\d{1,4}")) {
                return false;
            }
            if (Integer.parseInt(p) > 8000) {
                return false;
            }
        }
        return true;
    }
}
