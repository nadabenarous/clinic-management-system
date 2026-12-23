package tn.fst.clinic.dto;

import tn.fst.clinic.entity.Patient;

import java.time.LocalDate;

/** Ne contient aucune donnée médicale. */
public record PatientResponse(Long id, String firstName, String lastName, String phone, String email,
                              String fileNumber, LocalDate dateOfBirth, int age, String sex, String address,
                              String insuranceNumber, Boolean active) {

    public static PatientResponse from(Patient p) {
        return new PatientResponse(p.getId(), p.getFirstName(), p.getLastName(), p.getPhone(), p.getEmail(),
                p.getFileNumber(), p.getDateOfBirth(), p.getAge(), p.getSex(), p.getAddress(),
                p.getInsuranceNumber(), p.getActive());
    }
}
