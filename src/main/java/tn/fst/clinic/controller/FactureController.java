package tn.fst.clinic.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tn.fst.clinic.dto.*;
import tn.fst.clinic.service.*;
import org.springframework.format.annotation.DateTimeFormat;
import tn.fst.clinic.enums.FactureStatus;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/factures")
@RequiredArgsConstructor
public class FactureController {

    private final FactureService service;

    @GetMapping
    public List<FactureResponse> search(
            @RequestParam(required = false) Long patientId,
            @RequestParam(required = false) FactureStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return service.search(patientId, status, from, to);
    }

    @GetMapping("/billable")
    public List<BillableConsultation> billable() {
        return service.findBillable();
    }

    @GetMapping("/{id}")
    public FactureResponse findById(@PathVariable Long id) {
        return service.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public FactureResponse create(@Valid @RequestBody FactureRequest request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public FactureResponse update(@PathVariable Long id, @Valid @RequestBody FactureRequest request) {
        return service.update(id, request);
    }

    @PatchMapping("/{id}/cancel")
    public FactureResponse cancel(@PathVariable Long id) {
        return service.cancel(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }

    @GetMapping("/{id}/payments")
    public List<PaymentResponse> payments(@PathVariable Long id) {
        return service.payments(id);
    }

    @PostMapping("/{id}/payments")
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentResponse pay(@PathVariable Long id, @Valid @RequestBody PaymentRequest request) {
        return service.pay(id, request);
    }
}
