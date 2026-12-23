package tn.fst.clinic.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

import java.time.LocalDate;

/** Utilisé pour les secrétaires et les directeurs. */
public record EmployeeRequest(
        @NotBlank String firstName,
        @NotBlank String lastName,
        String phone,
        @Email String email,
        @NotBlank String employeeNumber,
        LocalDate hireDate) implements PersonFields {
}
