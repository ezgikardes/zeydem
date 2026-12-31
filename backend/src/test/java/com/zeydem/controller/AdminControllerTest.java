package com.zeydem.controller;

import com.jayway.jsonpath.JsonPath;
import com.zeydem.domain.Order;
import com.zeydem.domain.OrderLine;
import com.zeydem.domain.OrderStatus;
import com.zeydem.repository.OrderRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.skyscreamer.jsonassert.JSONAssert;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

// B1–B11, B15, B16 and B21–B24 of docs/features/admin/spec.md; a real server, because MockMvc has no session cookie
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@ExtendWith(OutputCaptureExtension.class)
class AdminControllerTest {

    private static final String RIGHT_LOGIN = """
            {"username": "test-uretici", "password": "test-sifre"}
            """;
    private static final String WRONG_PASSWORD = """
            {"username": "test-uretici", "password": "yanlis-sifre"}
            """;
    private static final String UNKNOWN_USERNAME = """
            {"username": "baskasi", "password": "test-sifre"}
            """;

    @LocalServerPort
    int port;

    @Autowired
    OrderRepository orderRepository;

    private final HttpClient http = HttpClient.newHttpClient();

    @Test
    void b1_rightLoginAnswers204WithAnHttpOnlySessionCookie() throws Exception {
        HttpResponse<String> response = postLogin(RIGHT_LOGIN);

        assertThat(response.statusCode()).isEqualTo(204);
        assertThat(response.headers().allValues("Set-Cookie"))
                .anySatisfy(cookie -> assertThat(cookie)
                        .startsWith("JSESSIONID=")
                        .contains("HttpOnly"));
    }

    @Test
    void b2_theSessionFromALoginAnswersTheUsername() throws Exception {
        String session = sessionCookie(postLogin(RIGHT_LOGIN));

        HttpResponse<String> response = getMe(session);

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.headers().firstValue("Content-Type")).hasValueSatisfying(
                type -> assertThat(type).startsWith("application/json"));
        assertThat(response.body()).isEqualTo("{\"username\":\"test-uretici\"}");
    }

    @Test
    void b3_wrongPasswordAnswers401WithoutASession() throws Exception {
        HttpResponse<String> response = postLogin(WRONG_PASSWORD);

        assertThat(response.statusCode()).isEqualTo(401);
        assertThat(response.headers().firstValue("Content-Type")).hasValueSatisfying(
                type -> assertThat(type).startsWith("application/problem+json"));
        Map<String, Object> problem = JsonPath.read(response.body(), "$");
        assertThat(problem).containsEntry("title", "Unauthorized").containsEntry("status", 401)
                .doesNotContainKey("detail");
        assertThat(response.headers().allValues("Set-Cookie"))
                .noneSatisfy(cookie -> assertThat(cookie).startsWith("JSESSIONID="));
    }

    // The same answer for both, so a guess cannot tell whether the username exists
    @Test
    void b4_unknownUsernameAnswersTheSameAsAWrongPassword() throws Exception {
        HttpResponse<String> wrongPassword = postLogin(WRONG_PASSWORD);
        HttpResponse<String> unknownUsername = postLogin(UNKNOWN_USERNAME);

        assertThat(unknownUsername.statusCode()).isEqualTo(wrongPassword.statusCode());
        assertThat(unknownUsername.body()).isEqualTo(wrongPassword.body());
        assertThat(unknownUsername.headers().allValues("Set-Cookie"))
                .noneSatisfy(cookie -> assertThat(cookie).startsWith("JSESSIONID="));
    }

    @Test
    void b5_emptyPasswordAnswers400NamingTheField() throws Exception {
        HttpResponse<String> response = postLogin("""
                {"username": "test-uretici", "password": ""}
                """);

        assertThat(response.statusCode()).isEqualTo(400);
        assertThat(JsonPath.<Object>read(response.body(), "$.errors"))
                .isEqualTo(JsonPath.read("[{\"field\": \"password\"}]", "$"));
    }

    @Test
    void b6_aWrongPasswordNeverReachesTheLog(CapturedOutput output) throws Exception {
        postLogin(WRONG_PASSWORD);

        assertThat(output.getAll()).doesNotContain("yanlis-sifre");
    }

    @Test
    void b7_noSessionAnswers401AsProblemDetail() throws Exception {
        HttpResponse<String> response = http.send(
                HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/admin/me")).GET().build(),
                HttpResponse.BodyHandlers.ofString());

        assertThat(response.statusCode()).isEqualTo(401);
        assertThat(response.headers().firstValue("Content-Type")).hasValueSatisfying(
                type -> assertThat(type).startsWith("application/problem+json"));
        Map<String, Object> problem = JsonPath.read(response.body(), "$");
        assertThat(problem).containsEntry("title", "Unauthorized").containsEntry("status", 401);
    }

    @Test
    void b8_theShopStaysOpenWithoutASession() throws Exception {
        HttpResponse<String> response = http.send(
                HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/products")).GET().build(),
                HttpResponse.BodyHandlers.ofString());

        assertThat(response.statusCode()).isEqualTo(200);
    }

    @Test
    void b9_healthStaysOpenWithoutASession() throws Exception {
        HttpResponse<String> response = http.send(
                HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/health")).GET().build(),
                HttpResponse.BodyHandlers.ofString());

        assertThat(response.statusCode()).isEqualTo(200);
    }

    @Test
    void b10_logoutEndsTheSessionForGood() throws Exception {
        String session = sessionCookie(postLogin(RIGHT_LOGIN));

        HttpResponse<String> logout = postLogout("Cookie", session);

        assertThat(logout.statusCode()).isEqualTo(204);
        assertThat(getMe(session).statusCode()).isEqualTo(401);
    }

    @Test
    void b11_logoutWithoutASessionAnswers401AsProblemDetail() throws Exception {
        HttpResponse<String> response = postLogout();

        assertThat(response.statusCode()).isEqualTo(401);
        assertThat(response.headers().firstValue("Content-Type")).hasValueSatisfying(
                type -> assertThat(type).startsWith("application/problem+json"));
        Map<String, Object> problem = JsonPath.read(response.body(), "$");
        assertThat(problem).containsEntry("title", "Unauthorized").containsEntry("status", 401);
    }

    @Test
    void b15_theListGivesAPaidOrderWithExactlyTheContractsFields() throws Exception {
        // Committed, because the server reads it on another thread; deleted at the end
        Order order = savePaidOrder();
        try {
            String session = sessionCookie(postLogin(RIGHT_LOGIN));

            HttpResponse<String> response = getOrders("Cookie", session);

            assertThat(response.statusCode()).isEqualTo(200);
            assertThat(response.body()).startsWith("[");
            // Found by its number: the database holds other orders too
            List<Map<String, Object>> rows =
                    JsonPath.read(response.body(), "$[?(@.number == " + order.getNumber() + ")]");
            assertThat(rows).containsExactly(Map.of(
                    "number", Math.toIntExact(order.getNumber()),
                    "createdAt", "2026-11-03T11:20:00Z",
                    "customerName", "Ad Soyad",
                    "total", "3040.00",
                    "status", "PAID"));
        } finally {
            orderRepository.deleteById(order.getId());
        }
    }

    @Test
    void b16_theListWithoutASessionAnswers401AsProblemDetail() throws Exception {
        HttpResponse<String> response = getOrders();

        assertThat(response.statusCode()).isEqualTo(401);
        assertThat(response.headers().firstValue("Content-Type")).hasValueSatisfying(
                type -> assertThat(type).startsWith("application/problem+json"));
        Map<String, Object> problem = JsonPath.read(response.body(), "$");
        assertThat(problem).containsEntry("title", "Unauthorized").containsEntry("status", 401);
    }

    @Test
    void b21_aPaidOrderComesWithExactlyTheContractsFields() throws Exception {
        Order order = newOrder(OrderStatus.PAID);
        order.setTotal(new BigDecimal("640.00"));
        OrderLine line = new OrderLine();
        line.setOrder(order);
        line.setProductId(3L);
        line.setName("Çiğ Badem");
        line.setAmount(new BigDecimal("500"));
        line.setUnit("g");
        line.setQuantity(2);
        line.setUnitPrice(new BigDecimal("320.00"));
        line.setLineTotal(new BigDecimal("640.00"));
        order.getLines().add(line);
        orderRepository.save(order);
        try {
            String session = sessionCookie(postLogin(RIGHT_LOGIN));

            HttpResponse<String> response = getOrder(order.getNumber(), "Cookie", session);

            assertThat(response.statusCode()).isEqualTo(200);
            // Strict: an extra field such as email or id fails; amounts must be strings
            JSONAssert.assertEquals("""
                    {"number": %d, "createdAt": "2026-11-03T11:20:00Z", "status": "PAID",
                     "customerName": "Ad Soyad", "phone": "05321234567", "city": "Manisa",
                     "district": "Yunusemre", "address": "Test Mah. 12. Sok. No 3",
                     "lines": [{"name": "Çiğ Badem", "amount": 500, "unit": "g", "quantity": 2,
                                "unitPrice": "320.00", "lineTotal": "640.00"}],
                     "total": "640.00"}
                    """.formatted(order.getNumber()), response.body(), true);
        } finally {
            orderRepository.deleteById(order.getId());
        }
    }

    @Test
    void b22_anUnpaidOrderAnswers404AsProblemDetail() throws Exception {
        Order order = orderRepository.save(newOrder(OrderStatus.PENDING));
        try {
            String session = sessionCookie(postLogin(RIGHT_LOGIN));

            HttpResponse<String> response = getOrder(order.getNumber(), "Cookie", session);

            assertThat(response.statusCode()).isEqualTo(404);
            assertThat(response.headers().firstValue("Content-Type")).hasValueSatisfying(
                    type -> assertThat(type).startsWith("application/problem+json"));
            Map<String, Object> problem = JsonPath.read(response.body(), "$");
            // No detail: a path with no endpoint answers 404 too, but with one
            assertThat(problem).containsEntry("title", "Not Found").containsEntry("status", 404)
                    .doesNotContainKey("detail");
        } finally {
            orderRepository.deleteById(order.getId());
        }
    }

    @Test
    void b23_anOrderWithoutASessionAnswers401AsProblemDetail() throws Exception {
        Order order = orderRepository.save(newOrder(OrderStatus.PAID));
        try {
            HttpResponse<String> response = getOrder(order.getNumber());

            assertThat(response.statusCode()).isEqualTo(401);
            assertThat(response.headers().firstValue("Content-Type")).hasValueSatisfying(
                    type -> assertThat(type).startsWith("application/problem+json"));
            Map<String, Object> problem = JsonPath.read(response.body(), "$");
            assertThat(problem).containsEntry("title", "Unauthorized").containsEntry("status", 401);
        } finally {
            orderRepository.deleteById(order.getId());
        }
    }

    @Test
    void b24_theCustomersDetailsNeverReachTheLog(CapturedOutput output) throws Exception {
        // Values no other test uses, so a match can only come from these two requests
        Order paid = orderRepository.save(withLogMarkers(newOrder(OrderStatus.PAID)));
        Order pending = orderRepository.save(withLogMarkers(newOrder(OrderStatus.PENDING)));
        try {
            String session = sessionCookie(postLogin(RIGHT_LOGIN));

            assertThat(getOrder(paid.getNumber(), "Cookie", session).statusCode()).isEqualTo(200);
            assertThat(getOrder(pending.getNumber(), "Cookie", session).statusCode()).isEqualTo(404);

            assertThat(output.getAll())
                    .doesNotContain("Kayıtsız Müşteri", "05009990024", "Gizlilik Sok. No 2424");
        } finally {
            orderRepository.deleteById(paid.getId());
            orderRepository.deleteById(pending.getId());
        }
    }

    private Order withLogMarkers(Order order) {
        order.setCustomerName("Kayıtsız Müşteri");
        order.setPhone("05009990024");
        order.setAddress("Gizlilik Sok. No 2424");
        return order;
    }

    private HttpResponse<String> getOrder(Long number, String... headers) throws Exception {
        HttpRequest.Builder request = HttpRequest.newBuilder(
                URI.create("http://localhost:" + port + "/admin/orders/" + number)).GET();
        if (headers.length > 0) {
            request.headers(headers);
        }
        return http.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }

    private Order savePaidOrder() {
        return orderRepository.save(newOrder(OrderStatus.PAID));
    }

    private Order newOrder(OrderStatus status) {
        Order order = new Order();
        order.setNumber(orderRepository.nextNumber());
        order.setStatus(status);
        order.setCustomerName("Ad Soyad");
        order.setPhone("05321234567");
        order.setEmail("ad@ornek.com");
        order.setCity("Manisa");
        order.setDistrict("Yunusemre");
        order.setAddress("Test Mah. 12. Sok. No 3");
        order.setTotal(new BigDecimal("3040.00"));
        order.setCreatedAt(Instant.parse("2026-11-03T11:20:00Z"));
        return order;
    }

    private HttpResponse<String> getOrders(String... headers) throws Exception {
        HttpRequest.Builder request =
                HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/admin/orders")).GET();
        if (headers.length > 0) {
            request.headers(headers);
        }
        return http.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> postLogin(String body) throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/admin/login"))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build();
        return http.send(request, HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> postLogout(String... headers) throws Exception {
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/admin/logout"))
                .POST(HttpRequest.BodyPublishers.noBody());
        if (headers.length > 0) {
            request.headers(headers);
        }
        return http.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }

    // "JSESSIONID=x7f3…; Path=/; HttpOnly" → "JSESSIONID=x7f3…", as the Next.js server sends it back
    private String sessionCookie(HttpResponse<String> login) {
        return login.headers().allValues("Set-Cookie").stream()
                .filter(cookie -> cookie.startsWith("JSESSIONID="))
                .map(cookie -> cookie.split(";")[0])
                .findFirst()
                .orElseThrow();
    }

    private HttpResponse<String> getMe(String sessionCookie) throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/admin/me"))
                .header("Cookie", sessionCookie)
                .GET()
                .build();
        return http.send(request, HttpResponse.BodyHandlers.ofString());
    }
}
