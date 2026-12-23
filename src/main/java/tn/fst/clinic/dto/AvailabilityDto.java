package tn.fst.clinic.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import tn.fst.clinic.entity.DoctorAvailability;

import java.time.LocalTime;

public record AvailabilityDto(Long id,
                              @NotNull @Min(1) @Max(7) Integer dayOfWeek,
                              @NotNull LocalTime startTime,
                              @NotNull LocalTime endTime,
                              Boolean active) {

    public static AvailabilityDto from(DoctorAvailability a) {
        return new AvailabilityDto(a.getId(), a.getDayOfWeek(), a.getStartTime(), a.getEndTime(), a.getActive());
    }
}
