package com.zeydem.dto;

import jakarta.validation.Valid;

import java.util.List;

// The body of POST /orders. No prices
// @Valid carries the check into customer
public record PlaceOrderRequest(@Valid CustomerRequest customer, List<OrderLineRequest> lines) {
}
