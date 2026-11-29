package com.zeydem.dto;

import java.util.UUID;

// The answer of POST /payments: the order and its status after the payment.
public record PaymentResponse(UUID id, String status) {
}
