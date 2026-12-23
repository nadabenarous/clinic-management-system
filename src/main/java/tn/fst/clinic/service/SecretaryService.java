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
public class SecretaryService {

    private final SecretaryRepository repository;

    @Transactional(readOnly = true)
    public List<EmployeeResponse> findAll() {
        return repository.findAll().stream().map(EmployeeResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public EmployeeResponse findById(Long id) {
        return EmployeeResponse.from(get(id));
    }

    public EmployeeResponse create(EmployeeRequest request) {
        return save(new Secretary(), request);
    }

    public EmployeeResponse update(Long id, EmployeeRequest request) {
        return save(get(id), request);
    }

    public void delete(Long id) {
        repository.delete(get(id));
    }

    private EmployeeResponse save(Secretary s, EmployeeRequest r) {
        PersonMapper.copy(r, s);
        s.setEmployeeNumber(r.employeeNumber());
        s.setHireDate(r.hireDate());
        return EmployeeResponse.from(repository.save(s));
    }

    private Secretary get(Long id) {
        return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Secrétaire", id));
    }
}
