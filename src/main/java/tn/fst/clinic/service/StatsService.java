package tn.fst.clinic.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.fst.clinic.dto.*;
import tn.fst.clinic.entity.*;
import tn.fst.clinic.exception.*;
import tn.fst.clinic.repository.*;
import tn.fst.clinic.enums.AppointmentStatus;
import tn.fst.clinic.enums.FactureStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class StatsService {

    private final AppointmentRepository appointmentRepository;
    private final ConsultationRepository consultationRepository;
    private final FactureRepository factureRepository;
    private final PaymentRepository paymentRepository;

    public StatsResponse dashboard(LocalDate from, LocalDate to) {
        LocalDateTime start = from.atStartOfDay();
        LocalDateTime end = to.atTime(LocalTime.of(23, 59, 59));
        long total = appointmentRepository.countByStartAtBetween(start, end);
        long cancelled = appointmentRepository
                .countByStatusAndStartAtBetween(AppointmentStatus.CANCELLED, start, end);
        BigDecimal revenue = paymentRepository.sumBetween(start, end);
        return new StatsResponse(
                consultationRepository.countPerDay(start, end),
                revenue == null ? BigDecimal.ZERO : revenue,
                factureRepository.countByStatusIn(List.of(FactureStatus.UNPAID, FactureStatus.PARTIALLY_PAID)),
                total == 0 ? 0 : (double) cancelled / total,
                appointmentRepository.rankDoctors(start, end),
                appointmentRepository.rankSpecialties(start, end));
    }
}
