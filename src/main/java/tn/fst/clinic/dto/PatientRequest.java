package tn.fst.clinic.dto;

import jakarta.validation.constraints.*;

import java.time.LocalDate;

public record PatientRequest(
        @NotBlank String firstName,
        @NotBlank String lastName,
        String phone,
        @Email String email,
        @NotBlank String fileNumber,
        @NotNull @PastOrPresent LocalDate dateOfBirth,
        String sex,
        String address,
        String insuranceNumber,
        Boolean active) implements PersonFields {
}
