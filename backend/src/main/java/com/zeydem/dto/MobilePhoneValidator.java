package com.zeydem.dto;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

public class MobilePhoneValidator implements ConstraintValidator<MobilePhone, String> {

    // The number as it is saved, 05xxxxxxxxx, or null when it is not a mobile number.
    public static String normalize(String phone) {
        String digits = phone.replaceAll("[\\s()-]", "");
        if (!digits.matches("(\\+90|0)?5\\d{9}")) {
            return null;
        }
        return "0" + digits.substring(digits.length() - 10);
    }

    // An empty number is @NotBlank's error; answering here too would name the field twice
    @Override
    public boolean isValid(String phone, ConstraintValidatorContext context) {
        return phone == null || phone.isBlank() || normalize(phone) != null;
    }
}
