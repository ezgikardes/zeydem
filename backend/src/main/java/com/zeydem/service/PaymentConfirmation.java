package com.zeydem.service;

import java.util.UUID;

// The provider's answer for one payment: which order, and whether it was paid
public record PaymentConfirmation(UUID orderId, PaymentResult result) {
}
