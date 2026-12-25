package com.zeydem.dto;

// Never logged, never sent back
public record LoginRequest(String username, String password) {
}
