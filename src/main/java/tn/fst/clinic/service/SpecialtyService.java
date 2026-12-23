package tn.fst.clinic.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.fst.clinic.dto.*;
import tn.fst.clinic.entity.*;
import tn.fst.clinic.exception.*;
import tn.fst.clinic.repository.*;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class SpecialtyService {

    private final SpecialtyRepository repository;

    @Transactional(readOnly = true)
    public List<SpecialtyDto> findAll() {
        return repository.findAll().stream().map(SpecialtyDto::from).toList();
    }

    @Transactional(readOnly = true)
    public SpecialtyDto findById(Long id) {
        return SpecialtyDto.from(get(id));
    }

    public SpecialtyDto create(SpecialtyDto dto) {
        if (repository.existsByNameIgnoreCase(dto.name())) {
            throw new BusinessException("Cette spécialité existe déjà");
        }
        return save(new Specialty(), dto);
    }

    public SpecialtyDto update(Long id, SpecialtyDto dto) {
        return save(get(id), dto);
    }

    public void delete(Long id) {
        repository.delete(get(id));
    }

    private SpecialtyDto save(Specialty s, SpecialtyDto dto) {
        s.setName(dto.name());
        s.setDescription(dto.description());
        return SpecialtyDto.from(repository.save(s));
    }

    private Specialty get(Long id) {
        return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Spécialité", id));
    }
}
