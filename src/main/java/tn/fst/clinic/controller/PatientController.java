package tn.fst.clinic.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tn.fst.clinic.dto.*;
import tn.fst.clinic.service.*;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;

@RestController
@RequestMapping("/api/patients")
@RequiredArgsConstructor
public class PatientController {

    private final PatientService service;

    /** Exemple : /api/patients?q=ben&page=0&size=10&sort=lastName */
    @GetMapping
    public PageResponse<PatientResponse> search(@RequestParam(required = false) String q,
                                                @PageableDefault(size = 20, sort = "lastName") Pageable pageable) {
        return service.search(q, pageable);
    }

    @GetMapping("/{id}")
    public PatientResponse findById(@PathVariable Long id) {
        return service.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PatientResponse create(@Valid @RequestBody PatientRequest request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public PatientResponse update(@PathVariable Long id, @Valid @RequestBody PatientRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }

    @GetMapping("/{id}/medical-record")
    public MedicalRecordDto medicalRecord(@PathVariable Long id) {
        return service.findMedicalRecord(id);
    }

    @PutMapping("/{id}/medical-record")
    public MedicalRecordDto updateMedicalRecord(@PathVariable Long id, @RequestBody MedicalRecordDto dto) {
        return service.updateMedicalRecord(id, dto);
    }
}
