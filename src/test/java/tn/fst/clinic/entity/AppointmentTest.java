package tn.fst.clinic.entity;

import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AppointmentTest {

    private Appointment slot(int startHour, int startMinute, int endHour, int endMinute) {
        Appointment a = new Appointment();
        a.setStartAt(LocalDateTime.of(2027, 1, 4, startHour, startMinute));
        a.setEndAt(LocalDateTime.of(2027, 1, 4, endHour, endMinute));
        return a;
    }

    @Test
    void detectsOverlap() {
        assertTrue(slot(10, 0, 10, 30).overlapsWith(slot(10, 15, 10, 45)));
        assertTrue(slot(10, 0, 11, 0).overlapsWith(slot(10, 15, 10, 30)));
    }

    @Test
    void adjacentSlotsDoNotOverlap() {
        assertFalse(slot(10, 0, 10, 30).overlapsWith(slot(10, 30, 11, 0)));
    }
}
