package com.zeydem.dto;

import com.fasterxml.jackson.annotation.JsonFormat;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

// The answer of POST /orders: the order and the page where it is paid.
public record PlacedOrderResponse(
        UUID id,
        Long number,
        String status,
        List<OrderLineResponse> lines,
        @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal total,
        String paymentPageUrl) {
}
