package com.zeydem.service;

// One answer for unknown, unpaid and malformed, so it does not reveal whether an order exists
public class OrderNotFoundException extends RuntimeException {

    public OrderNotFoundException(String idOrNumber) {
        super("No order found for " + idOrNumber);
    }
}
