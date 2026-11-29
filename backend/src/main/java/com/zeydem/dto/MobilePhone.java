package com.zeydem.dto;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

// A Turkish mobile number, written in any of the contract's forms
@Constraint(validatedBy = MobilePhoneValidator.class)
@Target(ElementType.FIELD)
@Retention(RetentionPolicy.RUNTIME)
public @interface MobilePhone {
    String message() default "not a mobile number";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
