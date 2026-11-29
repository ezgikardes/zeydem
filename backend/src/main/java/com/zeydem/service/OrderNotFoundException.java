package com.zeydem.service;

// No order has this id, or the id is not a UUID at all
public class OrderNotFoundException extends RuntimeException {

    public OrderNotFoundException(String id) {
        super("No order with id " + id);
    }
}
