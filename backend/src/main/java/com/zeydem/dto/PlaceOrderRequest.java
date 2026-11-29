package com.zeydem.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;

import java.util.List;

// The body of POST /orders
public record PlaceOrderRequest(
        @Valid CustomerRequest customer,
        @NotEmpty List<@Valid OrderLineRequest> lines) {
}
