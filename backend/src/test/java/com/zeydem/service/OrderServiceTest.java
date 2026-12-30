package com.zeydem.service;

import com.zeydem.domain.Order;
import com.zeydem.domain.OrderStatus;
import com.zeydem.dto.AdminOrderResponse;
import com.zeydem.dto.CustomerRequest;
import com.zeydem.dto.OrderLineRequest;
import com.zeydem.dto.PlaceOrderRequest;
import com.zeydem.dto.PlacedOrderResponse;
import com.zeydem.repository.OrderRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// What OrderService asks the payment gateway for, and B12–B14 of docs/features/admin/spec.md
@SpringBootTest
@ActiveProfiles("test")
@Transactional
class OrderServiceTest {

    @Autowired
    OrderService orderService;

    @Autowired
    OrderRepository orderRepository;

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

    @Test
    void b12_paidOrdersComeNewestFirst() {
        deleteAllOrders();
        // Saved as middle, oldest, newest, so neither the saving order nor the number gives the answer
        Order middle = saveOrder(OrderStatus.PAID, "2026-11-02T10:00:00Z");
        Order oldest = saveOrder(OrderStatus.PAID, "2026-11-01T10:00:00Z");
        Order newest = saveOrder(OrderStatus.PAID, "2026-11-03T10:00:00Z");

        assertThat(orderService.listPaid()).extracting(AdminOrderResponse::number)
                .containsExactly(newest.getNumber(), middle.getNumber(), oldest.getNumber());
    }

    @Test
    void b13_anUnpaidOrderIsNotListed() {
        deleteAllOrders();
        Order paid = saveOrder(OrderStatus.PAID, "2026-11-01T10:00:00Z");
        saveOrder(OrderStatus.PENDING, "2026-11-02T10:00:00Z");

        assertThat(orderService.listPaid()).extracting(AdminOrderResponse::number)
                .containsExactly(paid.getNumber());
    }

    @Test
    void b14_onlyAnUnpaidOrderGivesAnEmptyList() {
        deleteAllOrders();
        saveOrder(OrderStatus.PENDING, "2026-11-01T10:00:00Z");

        assertThat(orderService.listPaid()).isEmpty();
    }

    // Earlier browser tests leave paid orders in zeydem_test; the rollback brings them back
    private void deleteAllOrders() {
        // Not deleteAllInBatch: only deleteAll removes the order lines too
        orderRepository.deleteAll();
        orderRepository.flush();
    }

    private Order saveOrder(OrderStatus status, String createdAt) {
        Order order = new Order();
        order.setNumber(orderRepository.nextNumber());
        order.setStatus(status);
        order.setCustomerName("Ad Soyad");
        order.setPhone("05321234567");
        order.setEmail("ad@ornek.com");
        order.setCity("Manisa");
        order.setDistrict("Yunusemre");
        order.setAddress("Test Mah. 12. Sok. No 3");
        order.setTotal(new BigDecimal("450.00"));
        order.setCreatedAt(Instant.parse(createdAt));
        return orderRepository.save(order);
    }
}
