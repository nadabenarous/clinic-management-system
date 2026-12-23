package tn.fst.clinic.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tn.fst.clinic.dto.*;
import tn.fst.clinic.service.*;

import java.util.List;

@RestController
@RequestMapping("/api/specialties")
@RequiredArgsConstructor
public class SpecialtyController {

    private final SpecialtyService service;

    @GetMapping
    public List<SpecialtyDto> findAll() {
        return service.findAll();
    }

    @GetMapping("/{id}")
    public SpecialtyDto findById(@PathVariable Long id) {
        return service.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SpecialtyDto create(@Valid @RequestBody SpecialtyDto request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public SpecialtyDto update(@PathVariable Long id, @Valid @RequestBody SpecialtyDto request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
