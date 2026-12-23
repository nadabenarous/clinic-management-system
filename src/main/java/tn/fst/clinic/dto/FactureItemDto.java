package tn.fst.clinic.dto;

import jakarta.validation.constraints.*;
import tn.fst.clinic.entity.FactureItem;

import java.math.BigDecimal;

public record FactureItemDto(Long id, @NotBlank String description, @NotNull @Min(1) Integer quantity,
                             @NotNull @PositiveOrZero BigDecimal unitPrice, BigDecimal lineTotal) {

    public static FactureItemDto from(FactureItem i) {
        return new FactureItemDto(i.getId(), i.getDescription(), i.getQuantity(), i.getUnitPrice(),
                i.getLineTotal());
    }
}
