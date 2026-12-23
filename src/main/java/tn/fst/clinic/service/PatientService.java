package tn.fst.clinic.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.fst.clinic.dto.*;
import tn.fst.clinic.entity.*;
import tn.fst.clinic.exception.*;
import tn.fst.clinic.repository.*;
import org.springframework.data.domain.Pageable;

@Service
@RequiredArgsConstructor
@Transactional
public class PatientService {

    private final PatientRepository repository;

    @Transactional(readOnly = true)
    public PageResponse<PatientResponse> search(String q, Pageable pageable) {
        return PageResponse.of(repository.search(q == null ? "" : q.trim(), pageable), PatientResponse::from);
    }

    @Transactional(readOnly = true)
    public PatientResponse findById(Long id) {
        return PatientResponse.from(get(id));
    }

    public PatientResponse create(PatientRequest request) {
        Patient patient = new Patient();
        patient.openMedicalRecord();
        return save(patient, request);
    }

    public PatientResponse update(Long id, PatientRequest request) {
        return save(get(id), request);
    }

    public void delete(Long id) {
        repository.delete(get(id));
    }

    @Transactional(readOnly = true)
    public MedicalRecordDto findMedicalRecord(Long patientId) {
        return MedicalRecordDto.from(get(patientId).getMedicalRecord());
    }

    public MedicalRecordDto updateMedicalRecord(Long patientId, MedicalRecordDto dto) {
        MedicalRecord record = get(patientId).getMedicalRecord();
        record.setBloodGroup(dto.bloodGroup());
        record.setMedicalHistory(dto.medicalHistory());
        record.setAllergies(dto.allergies());
        record.setNotes(dto.notes());
        return MedicalRecordDto.from(record);
    }

    private PatientResponse save(Patient p, PatientRequest r) {
        PersonMapper.copy(r, p);
        p.setFileNumber(r.fileNumber());
        p.setDateOfBirth(r.dateOfBirth());
        p.setSex(r.sex());
        p.setAddress(r.address());
        p.setInsuranceNumber(r.insuranceNumber());
        p.setActive(r.active() == null || r.active());
        return PatientResponse.from(repository.save(p));
    }

    private Patient get(Long id) {
        return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Patient", id));
    }
}
