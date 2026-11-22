package com.zeydem.dto;

import java.util.List;

// The body of POST /orders. No prices: the server reads them from the product table.
public record PlaceOrderRequest(CustomerRequest customer, List<OrderLineRequest> lines) {
}
