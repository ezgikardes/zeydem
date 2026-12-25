package com.zeydem.controller;

import com.zeydem.dto.HealthResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

// Pinged by an outside scheduler so the free Render instance does not sleep (decision 009).
// It reads nothing, the database included, so that the ping lets Neon sleep.
@RestController
public class HealthController {

    @GetMapping("/health")
    public HealthResponse health() {
        return new HealthResponse("ok");
    }
}
