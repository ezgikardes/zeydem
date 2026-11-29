package com.zeydem.service;

// What the order service needs from a payment provider (iyzico; a fake in the tests).
// Two steps, because the customer pays on the provider's own page in between.
public interface PaymentGateway {

    // Starts the payment and answers the page the customer pays on
    String start(PaymentStart start);

    // Reads the result of a finished payment from the provider itself
    PaymentConfirmation confirm(String token);
}
