package com.zeydem.service;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

// What a provider needs to start a payment. Its own records, not the request DTOs, so the
// payment package never depends on dto (LayerRulesTest).
public record PaymentStart(UUID orderId, BigDecimal total, Buyer buyer, List<Item> items) {

    // The phone is already in 05xxxxxxxxx form
    public record Buyer(String name, String phone, String email, String city, String district,
                        String address) {
    }

    public record Item(Long productId, String name, BigDecimal lineTotal) {
    }
}
