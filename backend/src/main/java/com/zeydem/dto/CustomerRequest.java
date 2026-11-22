package com.zeydem.dto;

public record CustomerRequest(
        String name,
        String phone,
        String email,
        String city,
        String district,
        String address) {
}
