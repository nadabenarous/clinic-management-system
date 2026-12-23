package tn.fst.clinic.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.fst.clinic.dto.Ranking;
import tn.fst.clinic.entity.Appointment;
import tn.fst.clinic.enums.AppointmentStatus;

import java.time.LocalDateTime;
import java.util.List;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {

    /** Règle métier : existe-t-il un rendez-vous non annulé qui chevauche ce créneau ? */
    @Query("""
            select count(a) > 0 from Appointment a
            where a.doctor.id = :doctorId
              and a.status <> tn.fst.clinic.enums.AppointmentStatus.CANCELLED
              and a.startAt < :end and a.endAt > :start
              and (:excludedId is null or a.id <> :excludedId)
            """)
    boolean existsOverlap(@Param("doctorId") Long doctorId,
                          @Param("start") LocalDateTime start,
                          @Param("end") LocalDateTime end,
                          @Param("excludedId") Long excludedId);

    @Query("""
            select a from Appointment a
            where (:doctorId is null or a.doctor.id = :doctorId)
              and (:patientId is null or a.patient.id = :patientId)
              and a.startAt >= :from and a.startAt < :to
            order by a.startAt
            """)
    List<Appointment> search(@Param("doctorId") Long doctorId,
                             @Param("patientId") Long patientId,
                             @Param("from") LocalDateTime from,
                             @Param("to") LocalDateTime to);

    long countByStartAtBetween(LocalDateTime from, LocalDateTime to);

    long countByStatusAndStartAtBetween(AppointmentStatus status, LocalDateTime from, LocalDateTime to);

    @Query("""
            select new tn.fst.clinic.dto.Ranking(concat(d.firstName, ' ', d.lastName), count(a))
            from Appointment a join a.doctor d
            where a.startAt between :from and :to
            group by d.id, d.firstName, d.lastName
            order by count(a) desc
            """)
    List<Ranking> rankDoctors(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    @Query("""
            select new tn.fst.clinic.dto.Ranking(s.name, count(a))
            from Appointment a join a.doctor d join d.specialty s
            where a.startAt between :from and :to
            group by s.id, s.name
            order by count(a) desc
            """)
    List<Ranking> rankSpecialties(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);
}
