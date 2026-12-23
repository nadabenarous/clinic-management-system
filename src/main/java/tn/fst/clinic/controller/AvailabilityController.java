package tn.fst.clinic.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tn.fst.clinic.dto.*;
import tn.fst.clinic.service.*;

import java.util.List;

@RestController
@RequestMapping("/api/doctors/{doctorId}/availabilities")
@RequiredArgsConstructor
public class AvailabilityController {

    private final AvailabilityService service;

    @GetMapping
    public List<AvailabilityDto> findAll(@PathVariable Long doctorId) {
        return service.findByDoctor(doctorId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AvailabilityDto create(@PathVariable Long doctorId, @Valid @RequestBody AvailabilityDto dto) {
        return service.create(doctorId, dto);
    }

    @PutMapping("/{id}")
    public AvailabilityDto update(@PathVariable Long doctorId, @PathVariable Long id,
                                  @Valid @RequestBody AvailabilityDto dto) {
        return service.update(doctorId, id, dto);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long doctorId, @PathVariable Long id) {
        service.delete(doctorId, id);
    }
}
