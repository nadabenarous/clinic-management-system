package tn.fst.clinic.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tn.fst.clinic.dto.*;
import tn.fst.clinic.service.*;

import java.util.List;

@RestController
@RequestMapping("/api/consultations")
@RequiredArgsConstructor
public class ConsultationController {

    private final ConsultationService service;
    private final PrescriptionService prescriptionService;

    @GetMapping
    public List<ConsultationResponse> history(@RequestParam Long patientId) {
        return service.history(patientId);
    }

    @GetMapping("/{id}")
    public ConsultationResponse findById(@PathVariable Long id) {
        return service.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ConsultationResponse create(@RequestBody ConsultationRequest request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public ConsultationResponse update(@PathVariable Long id, @RequestBody ConsultationRequest request) {
        return service.update(id, request);
    }

    @PatchMapping("/{id}/complete")
    public ConsultationResponse complete(@PathVariable Long id) {
        return service.complete(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }

    @GetMapping("/{id}/prescriptions")
    public List<PrescriptionResponse> prescriptions(@PathVariable Long id) {
        return prescriptionService.findByConsultation(id);
    }

    @PostMapping("/{id}/prescriptions")
    @ResponseStatus(HttpStatus.CREATED)
    public PrescriptionResponse prescribe(@PathVariable Long id, @Valid @RequestBody PrescriptionRequest request) {
        return prescriptionService.create(id, request);
    }
}
