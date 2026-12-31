package com.zeydem.dto;

import com.fasterxml.jackson.annotation.JsonFormat;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

// GET /admin/orders/{number}: what packing needs, so phone and address but no email.
public record AdminOrderDetailResponse(
        Long number,
        Instant createdAt,
        String status,
        String customerName,
        String phone,
        String city,
        String district,
        String address,
        List<OrderLineResponse> lines,
        @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal total) {
}
