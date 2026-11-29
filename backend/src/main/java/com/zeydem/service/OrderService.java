package com.zeydem.service;

import com.zeydem.domain.Order;
import com.zeydem.domain.OrderLine;
import com.zeydem.domain.OrderStatus;
import com.zeydem.domain.Product;
import com.zeydem.dto.CustomerRequest;
import com.zeydem.dto.MobilePhoneValidator;
import com.zeydem.dto.OrderLineRequest;
import com.zeydem.dto.OrderLineResponse;
import com.zeydem.dto.OrderResponse;
import com.zeydem.dto.PlaceOrderRequest;
import com.zeydem.dto.PlacedOrderResponse;
import com.zeydem.repository.OrderRepository;
import com.zeydem.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final PaymentGateway paymentGateway;

    // One transaction: the order is saved only if every step before it succeeded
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

        // Skeleton so the ZEY-41 tests compile; the payment is started in the feat commit
        OrderStatus status = OrderStatus.PAID;

        CustomerRequest customer = request.customer();
        order.setNumber(orderRepository.nextNumber());
        order.setStatus(status);
        order.setCustomerName(customer.name());
        order.setPhone(MobilePhoneValidator.normalize(customer.phone()));
        order.setEmail(customer.email());
        order.setCity(customer.city());
        order.setDistrict(customer.district());
        order.setAddress(customer.address());
        order.setTotal(total);
        order.setCreatedAt(Instant.now());
        return new PlacedOrderResponse(orderRepository.save(order).getId());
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

    private static OrderResponse toResponse(Order order) {
        return new OrderResponse(order.getId(), order.getNumber(), order.getStatus().name(),
                order.getLines().stream()
                        .map(line -> new OrderLineResponse(line.getName(), line.getAmount(),
                                line.getUnit(), line.getQuantity(), line.getUnitPrice(),
                                line.getLineTotal()))
                        .toList(),
                order.getTotal());
    }
}
