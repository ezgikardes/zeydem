package com.zeydem.controller;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.matchesPattern;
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

    @Test
    void placesAPaidOrderPricedFromTheProductTable() throws Exception {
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
                {"id": "%s", "number": %d, "status": "PAID",
                 "lines": [
                   {"name": "Natürel Sızma Zeytinyağı", "amount": 1, "unit": "L",
                    "quantity": 2, "unitPrice": "450.00", "lineTotal": "900.00"},
                   {"name": "Çiğ Badem", "amount": 500, "unit": "g",
                    "quantity": 1, "unitPrice": "320.00", "lineTotal": "320.00"}],
                 "total": "1220.00"}
                """.formatted(id, number), JsonCompareMode.STRICT).match(result);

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

        // STRICT against the POST answer: same fields, same values, still no customer details
        mockMvc.perform(get("/orders/" + id))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_JSON))
                .andExpect(content().json(placed, JsonCompareMode.STRICT));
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
                .andExpect(jsonPath("$.title").value("Bad Request"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.instance").value("/orders"))
                .andExpect(jsonPath("$.detail").doesNotExist())
                // Only the field's path, nothing else: the frontend writes the message
                .andExpect(jsonPath("$.errors").value(List.of(Map.of("field", "customer." + field))));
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
