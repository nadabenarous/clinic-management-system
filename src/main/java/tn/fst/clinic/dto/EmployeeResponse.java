package tn.fst.clinic.dto;

import tn.fst.clinic.entity.Director;
import tn.fst.clinic.entity.Secretary;

import java.time.LocalDate;

public record EmployeeResponse(Long id, String firstName, String lastName, String phone, String email,
                               String employeeNumber, LocalDate hireDate) {

    public static EmployeeResponse from(Secretary s) {
        return new EmployeeResponse(s.getId(), s.getFirstName(), s.getLastName(), s.getPhone(), s.getEmail(),
                s.getEmployeeNumber(), s.getHireDate());
    }

    public static EmployeeResponse from(Director d) {
        return new EmployeeResponse(d.getId(), d.getFirstName(), d.getLastName(), d.getPhone(), d.getEmail(),
                d.getEmployeeNumber(), d.getHireDate());
    }
}
