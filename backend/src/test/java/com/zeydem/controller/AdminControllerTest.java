package com.zeydem.controller;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

// B1–B11 of docs/features/admin/spec.md; a real server, because MockMvc has no session cookie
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
