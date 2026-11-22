package com.zeydem.service;

import java.math.BigDecimal;

// What the order service needs from a payment provider (fake now, iyzico in ZEY-41)
public interface PaymentGateway {

    PaymentResult pay(BigDecimal total);
}
