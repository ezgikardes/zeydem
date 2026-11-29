package com.zeydem.payment;

import com.zeydem.service.PaymentGateway;
import com.zeydem.service.PaymentResult;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

// A stand-in until iyzico (ZEY-41): every payment succeeds and no money moves.
@Component
public class AlwaysPaidGateway implements PaymentGateway {

    @Override
    public PaymentResult pay(BigDecimal total) {
        return PaymentResult.PAID;
    }
}
