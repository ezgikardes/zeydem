package com.zeydem.dto;

import jakarta.validation.constraints.NotBlank;

// Never logged, never sent back
public record LoginRequest(@NotBlank String username, @NotBlank String password) {
}
