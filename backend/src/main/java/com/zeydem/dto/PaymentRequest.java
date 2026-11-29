package com.zeydem.dto;

import jakarta.validation.constraints.NotBlank;

// POST /payments: the token iyzico posted to the site's callback.
public record PaymentRequest(@NotBlank String token) {
}
