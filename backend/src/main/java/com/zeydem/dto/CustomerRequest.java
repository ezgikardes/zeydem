package com.zeydem.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;


public record CustomerRequest(
        @NotBlank String name,
        @NotBlank @MobilePhone String phone,
        @NotBlank @Pattern(regexp = "\\s*|[^\\s@]+@[^\\s@]+\\.[^\\s@]+") String email,
        @NotBlank String city,
        @NotBlank String district,
        @NotBlank String address) {
}
