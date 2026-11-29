package com.zeydem.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

// The body of POST /orders
public record PlaceOrderRequest(
        @NotNull @Valid CustomerRequest customer,
        @NotEmpty List<@Valid OrderLineRequest> lines) {
}
