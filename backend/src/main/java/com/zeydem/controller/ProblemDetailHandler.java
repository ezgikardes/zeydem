package com.zeydem.controller;

import com.zeydem.service.OrderNotFoundException;
import com.zeydem.service.ProductNotFoundException;
import com.zeydem.service.UnknownPaymentException;
import com.zeydem.service.UnknownProductException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import java.util.List;
import java.util.Map;

// Turns every error into the one error shape of contracts/openapi.yaml.
@Slf4j
@RestControllerAdvice
public class ProblemDetailHandler extends ResponseEntityExceptionHandler {

    // Not logged: an unknown slug or id is an expected answer, not a failure
    @ExceptionHandler({ProductNotFoundException.class, OrderNotFoundException.class})
    public ProblemDetail handleNotFound() {
        return ProblemDetail.forStatus(HttpStatus.NOT_FOUND);
    }

    // A wrong username or password is an expected answer, not a failure, so it is not logged
    @ExceptionHandler(AuthenticationException.class)
    public ProblemDetail handleWrongLogin() {
        return ProblemDetail.forStatus(HttpStatus.UNAUTHORIZED);
    }

    // A body that breaks a rule
    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(
            MethodArgumentNotValidException exception, HttpHeaders headers,
            HttpStatusCode status, WebRequest request) {
        List<String> fields = exception.getFieldErrors().stream()
                .map(error -> error.getField())
                .toList();
        return ResponseEntity.badRequest().body(badRequestNaming(fields));
    }

    @ExceptionHandler(UnknownProductException.class)
    public ProblemDetail handleUnknownProduct(UnknownProductException exception) {
        return badRequestNaming(List.of("lines[" + exception.line() + "].productId"));
    }

    // A token the provider does not know, or one for an order that is not ours
    @ExceptionHandler(UnknownPaymentException.class)
    public ProblemDetail handleUnknownPayment() {
        return badRequestNaming(List.of("token"));
    }

    private ProblemDetail badRequestNaming(List<String> fields) {
        ProblemDetail problem = ProblemDetail.forStatus(HttpStatus.BAD_REQUEST);
        problem.setProperty("errors", fields.stream().map(field -> Map.of("field", field)).toList());
        return problem;
    }

    @ExceptionHandler(Exception.class)
    public ProblemDetail handleUnexpected(Exception exception) {
        // The details go to the server log, never into the answer.
        log.error("Request failed", exception);
        return ProblemDetail.forStatus(HttpStatus.INTERNAL_SERVER_ERROR);
    }
}
