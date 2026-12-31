package com.zeydem.service;

import com.zeydem.domain.Order;
import com.zeydem.domain.OrderLine;
import com.zeydem.domain.OrderStatus;
import com.zeydem.domain.Product;
import com.zeydem.dto.AdminOrderDetailResponse;
import com.zeydem.dto.AdminOrderResponse;
import com.zeydem.dto.CustomerRequest;
import com.zeydem.dto.MobilePhoneValidator;
import com.zeydem.dto.OrderLineRequest;
import com.zeydem.dto.OrderLineResponse;
import com.zeydem.dto.OrderResponse;
import com.zeydem.dto.PaymentResponse;
import com.zeydem.dto.PlaceOrderRequest;
import com.zeydem.dto.PlacedOrderResponse;
import com.zeydem.repository.OrderRepository;
import com.zeydem.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final PaymentGateway paymentGateway;

    // One transaction: if iyzico cannot start the payment, the order is not saved either
    @Transactional
    public PlacedOrderResponse place(PlaceOrderRequest request) {
        Order order = new Order();
        BigDecimal total = BigDecimal.ZERO;
        for (int i = 0; i < request.lines().size(); i++) {
            OrderLineRequest requested = request.lines().get(i);
            int lineIndex = i;
            Product product = productRepository.findById(requested.productId())
                    .orElseThrow(() -> new UnknownProductException(lineIndex, requested.productId()));
            OrderLine line = toLine(product, requested.quantity());
            line.setOrder(order);
            order.getLines().add(line);
            total = total.add(line.getLineTotal());
        }

        CustomerRequest customer = request.customer();
        order.setNumber(orderRepository.nextNumber());
        order.setStatus(OrderStatus.PENDING);
        order.setCustomerName(customer.name());
        order.setPhone(MobilePhoneValidator.normalize(customer.phone()));
        order.setEmail(customer.email());
        order.setCity(customer.city());
        order.setDistrict(customer.district());
        order.setAddress(customer.address());
        order.setTotal(total);
        order.setCreatedAt(Instant.now());
        // Saved first: the payment is started with the order's id
        Order saved = orderRepository.save(order);

        String paymentPageUrl = paymentGateway.start(toPaymentStart(saved));
        OrderResponse placed = toResponse(saved);
        return new PlacedOrderResponse(placed.id(), placed.number(), placed.status(),
                placed.lines(), placed.total(), paymentPageUrl);
    }

    // The result comes from the provider, never from the callback. Asked twice, the same answer.
    @Transactional
    public PaymentResponse confirm(String token) {
        PaymentConfirmation confirmation = paymentGateway.confirm(token);
        Order order = orderRepository.findById(confirmation.orderId())
                .orElseThrow(() -> new UnknownPaymentException(token));
        // A switch expression: a new PaymentResult does not compile until it is handled here
        OrderStatus status = switch (confirmation.result()) {
            case PAID -> OrderStatus.PAID;
            case REFUSED -> order.getStatus();
        };
        order.setStatus(status);
        return new PaymentResponse(order.getId(), status.name());
    }

    // something that is not a UUID cannot be an order
    @Transactional(readOnly = true)
    public OrderResponse getOrder(String id) {
        UUID uuid;
        try {
            uuid = UUID.fromString(id);
        } catch (IllegalArgumentException notAUuid) {
            throw new OrderNotFoundException(id);
        }
        return toResponse(orderRepository.findById(uuid)
                .orElseThrow(() -> new OrderNotFoundException(id)));
    }

    @Transactional(readOnly = true)
    public List<AdminOrderResponse> listPaid() {
        return orderRepository.findByStatusOrderByCreatedAtDesc(OrderStatus.PAID).stream()
                .map(order -> new AdminOrderResponse(order.getNumber(), order.getCreatedAt(),
                        order.getCustomerName(), order.getTotal(), order.getStatus().name()))
                .toList();
    }

    @Transactional(readOnly = true)
    public AdminOrderDetailResponse getPaid(String number) {
        long parsed;
        try {
            parsed = Long.parseLong(number);
        } catch (NumberFormatException notANumber) {
            throw new OrderNotFoundException(number);
        }
        Order order = orderRepository.findByNumberAndStatus(parsed, OrderStatus.PAID)
                .orElseThrow(() -> new OrderNotFoundException(number));
        return new AdminOrderDetailResponse(order.getNumber(), order.getCreatedAt(),
                order.getStatus().name(), order.getCustomerName(), order.getPhone(), order.getCity(),
                order.getDistrict(), order.getAddress(), toLineResponses(order), order.getTotal());
    }

    // The price comes from the product table, never from the request
    private static OrderLine toLine(Product product, int quantity) {
        OrderLine line = new OrderLine();
        line.setProductId(product.getId());
        line.setName(product.getName());
        line.setAmount(product.getAmount());
        line.setUnit(product.getUnit());
        line.setQuantity(quantity);
        line.setUnitPrice(product.getPrice());
        line.setLineTotal(product.getPrice().multiply(BigDecimal.valueOf(quantity)));
        return line;
    }

    private static PaymentStart toPaymentStart(Order order) {
        return new PaymentStart(order.getId(), order.getTotal(),
                new PaymentStart.Buyer(order.getCustomerName(), order.getPhone(), order.getEmail(),
                        order.getCity(), order.getDistrict(), order.getAddress()),
                order.getLines().stream()
                        .map(line -> new PaymentStart.Item(line.getProductId(), line.getName(),
                                line.getLineTotal()))
                        .toList());
    }

    private static OrderResponse toResponse(Order order) {
        return new OrderResponse(order.getId(), order.getNumber(), order.getStatus().name(),
                toLineResponses(order), order.getTotal());
    }

    private static List<OrderLineResponse> toLineResponses(Order order) {
        return order.getLines().stream()
                .map(line -> new OrderLineResponse(line.getName(), line.getAmount(),
                        line.getUnit(), line.getQuantity(), line.getUnitPrice(),
                        line.getLineTotal()))
                .toList();
    }
}
