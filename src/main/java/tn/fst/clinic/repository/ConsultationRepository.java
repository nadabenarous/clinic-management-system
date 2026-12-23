package tn.fst.clinic.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.fst.clinic.dto.DailyCount;
import tn.fst.clinic.entity.Consultation;

import java.time.LocalDateTime;
import java.util.List;

public interface ConsultationRepository extends JpaRepository<Consultation, Long> {

    boolean existsByAppointmentId(Long appointmentId);

    List<Consultation> findByAppointmentPatientIdOrderByConsultationDateDesc(Long patientId);

    @Query("""
            select c from Consultation c
            where c.status = tn.fst.clinic.enums.ConsultationStatus.COMPLETED
              and not exists (select f.id from Facture f where f.consultation = c)
            order by c.consultationDate
            """)
    List<Consultation> findBillable();

    @Query("""
            select new tn.fst.clinic.dto.DailyCount(
                year(c.consultationDate), month(c.consultationDate), day(c.consultationDate), count(c))
            from Consultation c
            where c.consultationDate between :from and :to
            group by year(c.consultationDate), month(c.consultationDate), day(c.consultationDate)
            order by year(c.consultationDate), month(c.consultationDate), day(c.consultationDate)
            """)
    List<DailyCount> countPerDay(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);
}
