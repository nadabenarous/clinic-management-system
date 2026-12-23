package tn.fst.clinic.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.fst.clinic.dto.*;
import tn.fst.clinic.entity.*;
import tn.fst.clinic.exception.*;
import tn.fst.clinic.repository.*;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class DoctorService {

    private final DoctorRepository repository;
    private final SpecialtyRepository specialtyRepository;
    private final AppointmentRepository appointmentRepository;

    /** Filtres facultatifs : spécialité, et disponibilité réelle sur un créneau. */
    @Transactional(readOnly = true)
    public List<DoctorResponse> search(Long specialtyId, LocalDateTime from, LocalDateTime to) {
        if ((from == null) != (to == null)) {
            throw new BusinessException("Les paramètres from et to doivent être fournis ensemble");
        }
        List<Doctor> doctors = specialtyId == null ? repository.findAll() : repository.findBySpecialtyId(specialtyId);
        return doctors.stream()
                .filter(d -> from == null || d.isAvailableAt(from, to)
                        && !appointmentRepository.existsOverlap(d.getId(), from, to, null))
                .map(DoctorResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public DoctorResponse findById(Long id) {
        return DoctorResponse.from(get(id));
    }

    public DoctorResponse create(DoctorRequest request) {
        return save(new Doctor(), request);
    }

    public DoctorResponse update(Long id, DoctorRequest request) {
        return save(get(id), request);
    }

    public void delete(Long id) {
        repository.delete(get(id));
    }

    private DoctorResponse save(Doctor d, DoctorRequest r) {
        PersonMapper.copy(r, d);
        d.setRegistrationNumber(r.registrationNumber());
        d.setConsultationFee(r.consultationFee());
        d.setActive(r.active() == null || r.active());
        d.setSpecialty(specialtyRepository.findById(r.specialtyId())
                .orElseThrow(() -> new ResourceNotFoundException("Spécialité", r.specialtyId())));
        return DoctorResponse.from(repository.save(d));
    }

    private Doctor get(Long id) {
        return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Médecin", id));
    }
}
