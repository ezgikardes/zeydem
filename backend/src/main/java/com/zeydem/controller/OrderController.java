package com.zeydem.controller;

import com.zeydem.dto.OrderResponse;
import com.zeydem.dto.PaymentRequest;
import com.zeydem.dto.PaymentResponse;
import com.zeydem.dto.PlaceOrderRequest;
import com.zeydem.dto.PlacedOrderResponse;
import com.zeydem.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;

@RestController
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @PostMapping("/orders")
    public ResponseEntity<PlacedOrderResponse> placeOrder(
            @Valid @RequestBody PlaceOrderRequest request) {
        PlacedOrderResponse order = orderService.place(request);
        return ResponseEntity.created(URI.create("/orders/" + order.id())).body(order);
    }

    @GetMapping("/orders/{id}")
    public OrderResponse getOrder(@PathVariable String id) {
        return orderService.getOrder(id);
    }

    // Called by the Next.js server when iyzico sends the customer back
    @PostMapping("/payments")
    public PaymentResponse confirmPayment(@Valid @RequestBody PaymentRequest request) {
        return orderService.confirm(request.token());
    }
}
