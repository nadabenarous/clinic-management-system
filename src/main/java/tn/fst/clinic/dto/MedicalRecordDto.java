package tn.fst.clinic.dto;

import tn.fst.clinic.entity.MedicalRecord;

public record MedicalRecordDto(Long id, String bloodGroup, String medicalHistory, String allergies, String notes) {

    public static MedicalRecordDto from(MedicalRecord r) {
        return new MedicalRecordDto(r.getId(), r.getBloodGroup(), r.getMedicalHistory(), r.getAllergies(),
                r.getNotes());
    }
}
