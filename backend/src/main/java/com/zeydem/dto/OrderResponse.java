package com.zeydem.dto;

import com.fasterxml.jackson.annotation.JsonFormat;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

// The answer of POST /orders and GET /orders/{id}: no name, phone, email or address.
public record OrderResponse(
        UUID id,
        Long number,
        String status,
        List<OrderLineResponse> lines,
        @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal total) {
}
