package com.zeydem.service;

import com.zeydem.dto.CustomerRequest;
import com.zeydem.dto.OrderLineRequest;
import com.zeydem.dto.PlaceOrderRequest;
import com.zeydem.dto.PlacedOrderResponse;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// The seam between the order and the payment: what OrderService asks the gateway for
@SpringBootTest
@ActiveProfiles("test")
@Transactional
class OrderServiceTest {

    @Autowired
    OrderService orderService;

    @MockitoBean
    PaymentGateway paymentGateway;

    @Test
    void startsThePaymentForTheOrderAndTheTotalOfTheLines() {
        // A mock answers null unless told otherwise
        when(paymentGateway.start(any())).thenReturn("https://pay.test/page");
        CustomerRequest customer = new CustomerRequest("Ayşe Yılmaz", "0532 123 45 67",
                "ayse@ornek.com", "Manisa", "Yunusemre", "Atatürk Mah. 12. Sok. No 3");

        PlacedOrderResponse order = orderService.place(
                new PlaceOrderRequest(customer, List.of(new OrderLineRequest(1L, 2))));

        // Once, for this order, with product 1's 450.00 × 2 and the phone in 05 form
        ArgumentCaptor<PaymentStart> started = ArgumentCaptor.forClass(PaymentStart.class);
        verify(paymentGateway).start(started.capture());
        assertThat(started.getValue().orderId()).isEqualTo(order.id());
        assertThat(started.getValue().total()).isEqualTo(new BigDecimal("900.00"));
        assertThat(started.getValue().buyer().phone()).isEqualTo("05321234567");
    }
}
