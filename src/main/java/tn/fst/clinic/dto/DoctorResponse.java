package tn.fst.clinic.dto;

import tn.fst.clinic.entity.Doctor;

import java.math.BigDecimal;

public record DoctorResponse(Long id, String firstName, String lastName, String phone, String email,
                             String registrationNumber, BigDecimal consultationFee, Boolean active,
                             Long specialtyId, String specialtyName) {

    public static DoctorResponse from(Doctor d) {
        return new DoctorResponse(d.getId(), d.getFirstName(), d.getLastName(), d.getPhone(), d.getEmail(),
                d.getRegistrationNumber(), d.getConsultationFee(), d.getActive(),
                d.getSpecialty().getId(), d.getSpecialty().getName());
    }
}
