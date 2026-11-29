package com.zeydem.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

public record OrderLineRequest(Long productId, @Min(1) @Max(10) Integer quantity) {
}
