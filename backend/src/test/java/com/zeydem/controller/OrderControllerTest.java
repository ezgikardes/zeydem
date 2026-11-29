package com.zeydem.controller;

import com.jayway.jsonpath.JsonPath;
import com.zeydem.domain.Order;
import com.zeydem.repository.OrderRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.matchesPattern;
import static org.junit.jupiter.params.provider.Arguments.arguments;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// POST /orders and GET /orders/{id}.
// @Transactional undoes every saved order when a test ends.
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class OrderControllerTest {

    private static final String UUID_PATTERN =
            "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$";

    // The request carries no price: the server reads it from the product table
    private static final String RIGHT_ORDER = """
            {"customer": {"name": "Ayşe Yılmaz", "phone": "0532 123 45 67",
                          "email": "ayse@ornek.com", "city": "Manisa",
                          "district": "Yunusemre", "address": "Atatürk Mah. 12. Sok. No 3"},
             "lines": [{"productId": 1, "quantity": 2},
                       {"productId": 3, "quantity": 1}]}
            """;

    @Autowired
    MockMvc mockMvc;

    @Autowired
    OrderRepository orderRepository;

    @Test
    void placesAPendingOrderPricedFromTheProductTableAndAnswersItsPaymentPage() throws Exception {
        MvcResult result = mockMvc.perform(post("/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(RIGHT_ORDER))
                .andExpect(status().isCreated())
                .andExpect(content().contentType(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.id").value(matchesPattern(UUID_PATTERN)))
                .andExpect(jsonPath("$.number").isNumber())
                .andReturn();

        // id and number change from run to run, so they are read from the answer
        String body = result.getResponse().getContentAsString();
        String id = JsonPath.read(body, "$.id");
        Integer number = JsonPath.read(body, "$.number");
        content().json("""
                {"id": "%s", "number": %d, "status": "PENDING",
                 "lines": [
                   {"name": "Natürel Sızma Zeytinyağı", "amount": 1, "unit": "L",
                    "quantity": 2, "unitPrice": "450.00", "lineTotal": "900.00"},
                   {"name": "Çiğ Badem", "amount": 500, "unit": "g",
                    "quantity": 1, "unitPrice": "320.00", "lineTotal": "320.00"}],
                 "total": "1220.00",
                 "paymentPageUrl": "https://pay.test/%s"}
                """.formatted(id, number, id), JsonCompareMode.STRICT).match(result);

        // Location points at the order just made
        assertThat(result.getResponse().getHeader("Location")).isEqualTo("/orders/" + id);
    }

    @Test
    void numbersTwoOrdersInARow() throws Exception {
        Integer first = placeRightOrderAndReadNumber();
        Integer second = placeRightOrderAndReadNumber();

        assertThat(second).isEqualTo(first + 1);
    }

    // The confirmation page reads the order again, so a reload shows the same thing
    @Test
    void readsAPlacedOrderBackWithTheSameAnswer() throws Exception {
        String placed = mockMvc.perform(post("/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(RIGHT_ORDER))
                .andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(placed, "$.id");

        // STRICT against the POST answer without its payment page: same fields, same values,
        // still no customer details
        String withoutPaymentPage = JsonPath.parse(placed).delete("$.paymentPageUrl").jsonString();
        mockMvc.perform(get("/orders/" + id))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_JSON))
                .andExpect(content().json(withoutPaymentPage, JsonCompareMode.STRICT));
    }

    // A random UUID, an order number, and something that is not a UUID at all
    @ParameterizedTest
    @ValueSource(strings = {"3f1c2a9e-8b4d-4e6f-9a7b-2c5d8e1f0a34", "1001", "zeytin"})
    void answers404AsProblemDetailForAnUnknownOrder(String id) throws Exception {
        mockMvc.perform(get("/orders/" + id))
                .andExpect(status().isNotFound())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.title").value("Not Found"))
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.instance").value("/orders/" + id))
                .andExpect(jsonPath("$.detail").doesNotExist());
    }

    // Text that is only spaces counts as empty 
    @ParameterizedTest
    @CsvSource({
            "name, ''", "name, '   '",
            "phone, ''", "phone, '   '",
            "email, ''", "email, '   '",
            "city, ''", "city, '   '",
            "district, ''", "district, '   '",
            "address, ''", "address, '   '"})
    void answers400NamingAnEmptyCustomerField(String field, String blank) throws Exception {
        String order = RIGHT_ORDER.replaceFirst(
                "\"" + field + "\": \"[^\"]*\"", "\"" + field + "\": \"" + blank + "\"");

        mockMvc.perform(post("/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(order))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                // STRICT: no detail, and errors holds only the field's path; the frontend
                // writes the message
                .andExpect(content().json("""
                        {"title": "Bad Request", "status": 400, "instance": "/orders",
                         "errors": [{"field": "customer.%s"}]}
                        """.formatted(field), JsonCompareMode.STRICT));
    }

    // Only a mobile number is accepted
    @Test
    void answers400ForALandline() throws Exception {
        mockMvc.perform(post("/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(withPhone("0212 123 45 67")))
                .andExpect(status().isBadRequest())
                .andExpect(content().json("""
                        {"title": "Bad Request", "status": 400, "instance": "/orders",
                         "errors": [{"field": "customer.phone"}]}
                        """, JsonCompareMode.STRICT));
    }

    // The three ways of writing a mobile number in the contract, with spaces, dashes and brackets.
    @ParameterizedTest
    @ValueSource(strings = {"+90 532 123 45 67", "532-123-45-67", "0 (532) 123 45 67"})
    void savesTheMobileNumberIn05Form(String phone) throws Exception {
        String body = mockMvc.perform(post("/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(withPhone(phone)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        UUID id = UUID.fromString(JsonPath.read(body, "$.id"));

        assertThat(orderRepository.findById(id)).get()
                .extracting(Order::getPhone).isEqualTo("05321234567");
    }

    // Customer.email: no spaces, one "@", and at least one dot after it
    @ParameterizedTest
    @ValueSource(strings = {"ayse@ornek", "ayseornek.com", "ayse@ornek@com.tr", "ayse @ornek.com"})
    void answers400ForAWrongEmail(String email) throws Exception {
        mockMvc.perform(post("/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(RIGHT_ORDER.replace("ayse@ornek.com", email)))
                .andExpect(status().isBadRequest())
                .andExpect(content().json("""
                        {"title": "Bad Request", "status": 400, "instance": "/orders",
                         "errors": [{"field": "customer.email"}]}
                        """, JsonCompareMode.STRICT));
    }

    @Test
    void answers400ForAnOrderWithoutLines() throws Exception {
        String order = RIGHT_ORDER.replaceFirst("(?s)\"lines\": \\[.*\\]", "\"lines\": []");

        mockMvc.perform(post("/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(order))
                .andExpect(status().isBadRequest())
                .andExpect(content().json("""
                        {"title": "Bad Request", "status": 400, "instance": "/orders",
                         "errors": [{"field": "lines"}]}
                        """, JsonCompareMode.STRICT));
    }

    // A quantity is 1 to 10
    @ParameterizedTest
    @ValueSource(ints = {0, 11})
    void answers400ForAQuantityOutsideOneToTen(int quantity) throws Exception {
        String order = RIGHT_ORDER.replace(
                "{\"productId\": 1, \"quantity\": 2}",
                "{\"productId\": 1, \"quantity\": " + quantity + "}");

        mockMvc.perform(post("/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(order))
                .andExpect(status().isBadRequest())
                .andExpect(content().json("""
                        {"title": "Bad Request", "status": 400, "instance": "/orders",
                         "errors": [{"field": "lines[0].quantity"}]}
                        """, JsonCompareMode.STRICT));
    }

    // The contract requires these; a missing one is a broken rule, not a 500
    @ParameterizedTest
    @MethodSource("ordersWithAMissingPart")
    void answers400NamingAMissingPart(String order, String field) throws Exception {
        mockMvc.perform(post("/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(order))
                .andExpect(status().isBadRequest())
                .andExpect(content().json("""
                        {"title": "Bad Request", "status": 400, "instance": "/orders",
                         "errors": [{"field": "%s"}]}
                        """.formatted(field), JsonCompareMode.STRICT));
    }

    static Stream<Arguments> ordersWithAMissingPart() {
        String firstLine = "{\"productId\": 1, \"quantity\": 2}";
        return Stream.of(
                arguments(RIGHT_ORDER.replaceFirst("(?s)\"customer\": \\{.*?\\},", ""), "customer"),
                arguments(RIGHT_ORDER.replace(firstLine, "{\"quantity\": 2}"), "lines[0].productId"),
                arguments(RIGHT_ORDER.replace(firstLine, "{\"productId\": 1}"), "lines[0].quantity"));
    }

    // Only the database knows which products exist, so this rule is the service's, not a Bean Validation one
    @Test
    void answers400ForAnUnknownProductAndSavesNothing() throws Exception {
        long ordersBefore = orderRepository.count();
        String order = RIGHT_ORDER.replace(
                "{\"productId\": 1, \"quantity\": 2}", "{\"productId\": 999, \"quantity\": 2}");

        mockMvc.perform(post("/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(order))
                .andExpect(status().isBadRequest())
                .andExpect(content().json("""
                        {"title": "Bad Request", "status": 400, "instance": "/orders",
                         "errors": [{"field": "lines[0].productId"}]}
                        """, JsonCompareMode.STRICT));

        assertThat(orderRepository.count()).isEqualTo(ordersBefore);
    }

    // A client that sends more than the contract asks for changes nothing
    @Test
    void ignoresAPriceSentWithALine() throws Exception {
        String order = RIGHT_ORDER.replace(
                "{\"productId\": 1, \"quantity\": 2}",
                "{\"productId\": 1, \"quantity\": 2, \"price\": \"1.00\"}");

        mockMvc.perform(post("/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(order))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.lines[0].unitPrice").value("450.00"))
                .andExpect(jsonPath("$.total").value("1220.00"));
    }

    private String withPhone(String phone) {
        return RIGHT_ORDER.replace("\"phone\": \"0532 123 45 67\"", "\"phone\": \"" + phone + "\"");
    }

    // ZEY-41: the Next.js server confirms a payment that came back from iyzico.
    @Test
    void confirmsAPaidPaymentAndTheOrderBecomesPaid() throws Exception {
        String id = placeRightOrderAndReadId();

        confirm("paid:" + id)
                .andExpect(status().isOk())
                .andExpect(content().json("""
                        {"id": "%s", "status": "PAID"}
                        """.formatted(id), JsonCompareMode.STRICT));

        mockMvc.perform(get("/orders/" + id))
                .andExpect(jsonPath("$.status").value("PAID"));
    }

    // A reload of the callback page sends the same token again
    @Test
    void confirmsTheSamePaymentTwiceWithTheSameAnswer() throws Exception {
        String id = placeRightOrderAndReadId();
        String paid = """
                {"id": "%s", "status": "PAID"}
                """.formatted(id);

        confirm("paid:" + id).andExpect(content().json(paid, JsonCompareMode.STRICT));
        confirm("paid:" + id)
                .andExpect(status().isOk())
                .andExpect(content().json(paid, JsonCompareMode.STRICT));
    }

    @Test
    void leavesARefusedOrderPending() throws Exception {
        String id = placeRightOrderAndReadId();

        confirm("refused:" + id)
                .andExpect(status().isOk())
                .andExpect(content().json("""
                        {"id": "%s", "status": "PENDING"}
                        """.formatted(id), JsonCompareMode.STRICT));

        mockMvc.perform(get("/orders/" + id))
                .andExpect(jsonPath("$.status").value("PENDING"));
    }

    // Empty, only spaces, or a token the payment provider does not know
    @ParameterizedTest
    @ValueSource(strings = {"", "   ", "not-a-token"})
    void answers400NamingTheTokenItCannotUse(String token) throws Exception {
        confirm(token)
                .andExpect(status().isBadRequest())
                .andExpect(content().json("""
                        {"title": "Bad Request", "status": 400, "instance": "/payments",
                         "errors": [{"field": "token"}]}
                        """, JsonCompareMode.STRICT));
    }

    private ResultActions confirm(String token) throws Exception {
        return mockMvc.perform(post("/payments")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"token": "%s"}
                        """.formatted(token)));
    }

    private String placeRightOrderAndReadId() throws Exception {
        String body = mockMvc.perform(post("/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(RIGHT_ORDER))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    private Integer placeRightOrderAndReadNumber() throws Exception {
        String body = mockMvc.perform(post("/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(RIGHT_ORDER))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.number");
    }
}
