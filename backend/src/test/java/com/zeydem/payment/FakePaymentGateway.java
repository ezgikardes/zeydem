package com.zeydem.payment;

import com.zeydem.service.PaymentConfirmation;
import com.zeydem.service.PaymentGateway;
import com.zeydem.service.PaymentResult;
import com.zeydem.service.PaymentStart;
import com.zeydem.service.UnknownPaymentException;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.util.UUID;

// The tests' stand-in for iyzico: no network, and the token says what happened.
@Component
@Profile("test")
public class FakePaymentGateway implements PaymentGateway {

    @Override
    public String start(PaymentStart start) {
        return "https://pay.test/" + start.orderId();
    }

    @Override
    public PaymentConfirmation confirm(String token) {
        String[] parts = token.split(":", 2);
        if (parts.length == 2 && parts[0].equals("paid")) {
            return new PaymentConfirmation(UUID.fromString(parts[1]), PaymentResult.PAID);
        }
        if (parts.length == 2 && parts[0].equals("refused")) {
            return new PaymentConfirmation(UUID.fromString(parts[1]), PaymentResult.REFUSED);
        }
        throw new UnknownPaymentException(token);
    }
}
