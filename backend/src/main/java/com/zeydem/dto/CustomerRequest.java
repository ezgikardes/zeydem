package com.zeydem.dto;

import jakarta.validation.constraints.NotBlank;

// @NotBlank also refuses text that is only spaces, as the contract asks
public record CustomerRequest(
        @NotBlank String name,
        @NotBlank @MobilePhone String phone,
        @NotBlank String email,
        @NotBlank String city,
        @NotBlank String district,
        @NotBlank String address) {
}
