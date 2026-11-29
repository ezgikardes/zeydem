package com.zeydem.service;

// The provider does not know this token. ProblemDetailHandler turns it into a 400 naming token.
public class UnknownPaymentException extends RuntimeException {

    public UnknownPaymentException(String token) {
        super("The payment provider does not know token " + token);
    }
}
