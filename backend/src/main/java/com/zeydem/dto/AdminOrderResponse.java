package com.zeydem.dto;

import com.fasterxml.jackson.annotation.JsonFormat;

import java.math.BigDecimal;
import java.time.Instant;

// One row of GET /admin/orders: the customer's name, but no phone, email or address.
public record AdminOrderResponse(
        Long number,
        Instant createdAt,
        String customerName,
        @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal total,
        String status) {
}
