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
public class AvailabilityService {

    private final DoctorAvailabilityRepository repository;
    private final DoctorRepository doctorRepository;

    @Transactional(readOnly = true)
    public List<AvailabilityDto> findByDoctor(Long doctorId) {
        return repository.findByDoctorIdOrderByDayOfWeekAscStartTimeAsc(doctorId).stream()
                .map(AvailabilityDto::from).toList();
    }

    public AvailabilityDto create(Long doctorId, AvailabilityDto dto) {
        DoctorAvailability a = new DoctorAvailability();
        a.setDoctor(doctorRepository.findById(doctorId)
                .orElseThrow(() -> new ResourceNotFoundException("Médecin", doctorId)));
        return save(a, dto);
    }

    public AvailabilityDto update(Long doctorId, Long id, AvailabilityDto dto) {
        return save(get(doctorId, id), dto);
    }

    public void delete(Long doctorId, Long id) {
        repository.delete(get(doctorId, id));
    }

    private AvailabilityDto save(DoctorAvailability a, AvailabilityDto dto) {
        if (!dto.startTime().isBefore(dto.endTime())) {
            throw new BusinessException("L'heure de début doit précéder l'heure de fin");
        }
        a.setDayOfWeek(dto.dayOfWeek());
        a.setStartTime(dto.startTime());
        a.setEndTime(dto.endTime());
        a.setActive(dto.active() == null || dto.active());
        return AvailabilityDto.from(repository.save(a));
    }

    private DoctorAvailability get(Long doctorId, Long id) {
        return repository.findById(id)
                .filter(a -> a.getDoctor().getId().equals(doctorId))
                .orElseThrow(() -> new ResourceNotFoundException("Disponibilité", id));
    }
}
