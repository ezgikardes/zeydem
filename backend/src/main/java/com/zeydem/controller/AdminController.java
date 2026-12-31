package com.zeydem.controller;

import com.zeydem.dto.AdminOrderDetailResponse;
import com.zeydem.dto.AdminOrderResponse;
import com.zeydem.dto.AdminResponse;
import com.zeydem.dto.LoginRequest;
import com.zeydem.service.OrderService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AuthenticationManager authenticationManager;
    private final OrderService orderService;

    // Spring Security does not keep a login made in a controller; this saves it in the session
    private final SecurityContextRepository sessions = new HttpSessionSecurityContextRepository();

    @PostMapping("/login")
    public ResponseEntity<Void> login(@Valid @RequestBody LoginRequest login,
                                      HttpServletRequest request, HttpServletResponse response) {
        Authentication producer = authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(login.username(), login.password()));

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(producer);
        SecurityContextHolder.setContext(context);
        sessions.saveContext(context, request, response);

        return ResponseEntity.noContent().build();
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpSession session) {
        session.invalidate();
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/orders")
    public List<AdminOrderResponse> orders() {
        return orderService.listPaid();
    }

    @GetMapping("/orders/{number}")
    public AdminOrderDetailResponse order(@PathVariable String number) {
        return orderService.getPaid(number);
    }

    @GetMapping("/me")
    public AdminResponse me(Authentication producer) {
        return new AdminResponse(producer.getName());
    }
}
