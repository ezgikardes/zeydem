package com.zeydem.service;

import com.zeydem.domain.Order;
import com.zeydem.domain.OrderLine;
import com.zeydem.domain.OrderStatus;
import com.zeydem.dto.AdminOrderDetailResponse;
import com.zeydem.dto.AdminOrderResponse;
import com.zeydem.dto.CustomerRequest;
import com.zeydem.dto.OrderLineRequest;
import com.zeydem.dto.OrderLineResponse;
import com.zeydem.dto.PlaceOrderRequest;
import com.zeydem.dto.PlacedOrderResponse;
import com.zeydem.repository.OrderRepository;
import jakarta.persistence.EntityManager;
import org.assertj.core.api.recursive.comparison.RecursiveComparisonConfiguration;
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
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// What OrderService asks the payment gateway for, and B12–B14 and B17–B20 of docs/features/admin/spec.md
@SpringBootTest
@ActiveProfiles("test")
@Transactional
class OrderServiceTest {

    @Autowired
    OrderService orderService;

    @Autowired
    OrderRepository orderRepository;

    @Autowired
    EntityManager entityManager;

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

    @Test
    void b17_aPaidOrderComesWithItsCustomerLinesAndTotal() {
        Order order = saveOrder(OrderStatus.PAID, "2026-11-03T11:20:00Z");
        order.setTotal(new BigDecimal("1090.00"));
        addLine(order, 1L, "Natürel Sızma Zeytinyağı", "1", "L", 1, "450.00", "450.00");
        addLine(order, 3L, "Çiğ Badem", "500", "g", 2, "320.00", "640.00");
        // Cleared, so the answer is read from the database and not from the object saved above
        entityManager.flush();
        entityManager.clear();

        AdminOrderDetailResponse found = orderService.getPaid(String.valueOf(order.getNumber()));

        assertThat(found).isNotNull();
        assertThat(found.number()).isEqualTo(order.getNumber());
        assertThat(found.createdAt()).isEqualTo(Instant.parse("2026-11-03T11:20:00Z"));
        assertThat(found.status()).isEqualTo("PAID");
        assertThat(found.customerName()).isEqualTo("Ad Soyad");
        assertThat(found.phone()).isEqualTo("05321234567");
        assertThat(found.city()).isEqualTo("Manisa");
        assertThat(found.district()).isEqualTo("Yunusemre");
        assertThat(found.address()).isEqualTo("Test Mah. 12. Sok. No 3");
        assertThat(found.total()).isEqualByComparingTo("1090.00");
        // Compared by value: the database gives 500 back as 500.00
        assertThat(found.lines())
                .usingRecursiveFieldByFieldElementComparator(RecursiveComparisonConfiguration.builder()
                        .withComparatorForType(BigDecimal::compareTo, BigDecimal.class)
                        .build())
                .containsExactlyInAnyOrder(
                        new OrderLineResponse("Natürel Sızma Zeytinyağı", new BigDecimal("1"), "L", 1,
                                new BigDecimal("450.00"), new BigDecimal("450.00")),
                        new OrderLineResponse("Çiğ Badem", new BigDecimal("500"), "g", 2,
                                new BigDecimal("320.00"), new BigDecimal("640.00")));
    }

    @Test
    void b18_anUnpaidOrderIsNotFound() {
        Order order = saveOrder(OrderStatus.PENDING, "2026-11-03T11:20:00Z");

        assertThatThrownBy(() -> orderService.getPaid(String.valueOf(order.getNumber())))
                .isInstanceOf(OrderNotFoundException.class);
    }

    @Test
    void b19_anUnknownNumberIsNotFound() {
        deleteAllOrders();

        assertThatThrownBy(() -> orderService.getPaid("999999999"))
                .isInstanceOf(OrderNotFoundException.class);
    }

    @Test
    void b20_aValueThatIsNotANumberIsNotFound() {
        assertThatThrownBy(() -> orderService.getPaid("abc"))
                .isInstanceOf(OrderNotFoundException.class);
    }

    private void addLine(Order order, Long productId, String name, String amount, String unit,
                         int quantity, String unitPrice, String lineTotal) {
        OrderLine line = new OrderLine();
        line.setOrder(order);
        line.setProductId(productId);
        line.setName(name);
        line.setAmount(new BigDecimal(amount));
        line.setUnit(unit);
        line.setQuantity(quantity);
        line.setUnitPrice(new BigDecimal(unitPrice));
        line.setLineTotal(new BigDecimal(lineTotal));
        order.getLines().add(line);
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
