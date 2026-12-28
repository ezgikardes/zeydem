package com.zeydem.payment;

import com.iyzipay.Options;
import com.iyzipay.model.Address;
import com.iyzipay.model.BasketItem;
import com.iyzipay.model.BasketItemType;
import com.iyzipay.model.Buyer;
import com.iyzipay.model.CheckoutForm;
import com.iyzipay.model.CheckoutFormInitialize;
import com.iyzipay.model.Currency;
import com.iyzipay.model.Locale;
import com.iyzipay.model.PaymentGroup;
import com.iyzipay.request.CreateCheckoutFormInitializeRequest;
import com.iyzipay.request.RetrieveCheckoutFormRequest;
import com.zeydem.service.PaymentConfirmation;
import com.zeydem.service.PaymentGateway;
import com.zeydem.service.PaymentResult;
import com.zeydem.service.PaymentStart;
import com.zeydem.service.UnknownPaymentException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.util.UUID;

// iyzico's hosted payment page (Checkout Form). The tests use FakePaymentGateway instead.
// Only ids, statuses and error codes are logged: never the customer's or the card's details.
@Slf4j
@Component
@Profile("!test")
public class IyzicoGateway implements PaymentGateway {

    // The sandbox accepts this identity number; a live account needs the customer's real one
    private static final String SANDBOX_IDENTITY_NUMBER = "11111111111";
    // The customer's IP is not passed through yet (spec, "Bilinen sınırlar")
    private static final String FIXED_IP = "85.34.78.112";

    private final Options options;
    private final String callbackUrl;

    public IyzicoGateway(@Value("${iyzico.api-key}") String apiKey,
                         @Value("${iyzico.secret-key}") String secretKey,
                         @Value("${iyzico.base-url}") String baseUrl,
                         @Value("${site.url}") String siteUrl) {
        options = new Options();
        options.setApiKey(apiKey);
        options.setSecretKey(secretKey);
        options.setBaseUrl(baseUrl);
        callbackUrl = siteUrl + "/odeme/sonuc";
    }

    @Override
    public String start(PaymentStart start) {
        String orderId = start.orderId().toString();
        CreateCheckoutFormInitializeRequest request = new CreateCheckoutFormInitializeRequest();
        request.setLocale(Locale.TR.getValue());
        request.setConversationId(orderId);
        request.setBasketId(orderId);
        request.setPrice(start.total());
        request.setPaidPrice(start.total());
        request.setCurrency(Currency.TRY.name());
        request.setPaymentGroup(PaymentGroup.PRODUCT.name());
        request.setCallbackUrl(callbackUrl);
        request.setBuyer(toBuyer(orderId, start.buyer()));
        request.setShippingAddress(toAddress(start.buyer()));
        request.setBillingAddress(toAddress(start.buyer()));
        request.setBasketItems(start.items().stream().map(IyzicoGateway::toBasketItem).toList());

        CheckoutFormInitialize answer = CheckoutFormInitialize.create(request, options);
        if (!"success".equals(answer.getStatus())) {
            // Thrown inside OrderService's transaction, so the order is not saved
            throw new IllegalStateException("iyzico could not start the payment for order "
                    + orderId + ": " + answer.getErrorCode() + " " + answer.getErrorMessage());
        }
        return answer.getPaymentPageUrl();
    }

    @Override
    public PaymentConfirmation confirm(String token) {
        RetrieveCheckoutFormRequest request = new RetrieveCheckoutFormRequest();
        request.setLocale(Locale.TR.getValue());
        request.setToken(token);

        CheckoutForm answer = CheckoutForm.retrieve(request, options);
        // Without a basket id iyzico does not know this token, or it is not one of our payments
        if (answer.getBasketId() == null) {
            log.info("iyzico does not know a token: {} {}", answer.getErrorCode(), answer.getErrorMessage());
            throw new UnknownPaymentException(token);
        }
        UUID orderId = UUID.fromString(answer.getBasketId());
        if ("SUCCESS".equals(answer.getPaymentStatus())) {
            return new PaymentConfirmation(orderId, PaymentResult.PAID);
        }
        log.info("iyzico refused the payment for order {}: {} {}", orderId,
                answer.getErrorCode(), answer.getErrorMessage());
        return new PaymentConfirmation(orderId, PaymentResult.REFUSED);
    }

    private static Buyer toBuyer(String orderId, PaymentStart.Buyer customer) {
        String[] nameAndSurname = splitAtLastSpace(customer.name());
        Buyer buyer = new Buyer();
        buyer.setId(orderId);
        buyer.setName(nameAndSurname[0]);
        buyer.setSurname(nameAndSurname[1]);
        // 05321234567 -> +905321234567
        buyer.setGsmNumber("+9" + customer.phone());
        buyer.setEmail(customer.email());
        buyer.setIdentityNumber(SANDBOX_IDENTITY_NUMBER);
        buyer.setRegistrationAddress(customer.address());
        buyer.setCity(customer.city());
        buyer.setCountry("Turkey");
        buyer.setIp(FIXED_IP);
        return buyer;
    }

    private static Address toAddress(PaymentStart.Buyer customer) {
        Address address = new Address();
        address.setContactName(customer.name());
        address.setCity(customer.city());
        address.setCountry("Turkey");
        address.setAddress(customer.address() + ", " + customer.district());
        return address;
    }

    private static BasketItem toBasketItem(PaymentStart.Item line) {
        BasketItem item = new BasketItem();
        item.setId(line.productId().toString());
        item.setName(line.name());
        item.setCategory1("Gıda");
        item.setItemType(BasketItemType.PHYSICAL.name());
        // The line total, so the items add up to the price, as iyzico requires
        item.setPrice(line.lineTotal());
        return item;
    }

    // "Ayşe Nur Yılmaz" -> "Ayşe Nur", "Yılmaz". A single word is both, since iyzico needs both.
    private static String[] splitAtLastSpace(String fullName) {
        String trimmed = fullName.trim();
        int space = trimmed.lastIndexOf(' ');
        if (space < 0) {
            return new String[]{trimmed, trimmed};
        }
        return new String[]{trimmed.substring(0, space).trim(), trimmed.substring(space + 1)};
    }
}
