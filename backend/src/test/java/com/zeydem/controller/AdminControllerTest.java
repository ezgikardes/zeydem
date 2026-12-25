package com.zeydem.controller;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import static org.assertj.core.api.Assertions.assertThat;

// POST /admin/login and GET /admin/me, checks B1–B8 of docs/features/admin/spec.md.
// A real server on a free port, not MockMvc: the session cookie is made by the server
// (Tomcat), and MockMvc has none, so only a real HTTP answer shows Set-Cookie as the
// Next.js server will receive it.
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class AdminControllerTest {

    // The test account of application-test.yaml
    private static final String RIGHT_LOGIN = """
            {"username": "test-uretici", "password": "test-sifre"}
            """;

    @LocalServerPort
    int port;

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

    private HttpResponse<String> postLogin(String body) throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/admin/login"))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build();
        return http.send(request, HttpResponse.BodyHandlers.ofString());
    }
}
