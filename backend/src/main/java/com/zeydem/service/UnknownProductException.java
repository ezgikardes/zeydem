package com.zeydem.service;

// An order line names a product that does not exist
public class UnknownProductException extends RuntimeException {

    private final int line;

    public UnknownProductException(int line, Long productId) {
        super("No product with id " + productId + " on line " + line);
        this.line = line;
    }

    // The line's place in the request, counted from 0
    public int line() {
        return line;
    }
}
