package tn.fst.clinic.dto;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import tn.fst.clinic.enums.PaymentMethod;

import java.math.BigDecimal;

public record PaymentRequest(@NotNull @Positive @Digits(integer = 9, fraction = 3) BigDecimal amount,
                             @NotNull PaymentMethod method,
                             String reference) {
}
