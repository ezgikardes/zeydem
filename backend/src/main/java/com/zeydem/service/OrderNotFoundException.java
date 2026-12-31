package com.zeydem.service;

// Unknown and malformed look the same to the caller; for the producer, unpaid does too
public class OrderNotFoundException extends RuntimeException {

    public OrderNotFoundException(String idOrNumber) {
        super("No order found for " + idOrNumber);
    }
}
