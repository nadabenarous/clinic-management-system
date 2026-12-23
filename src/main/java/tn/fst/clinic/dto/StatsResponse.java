package tn.fst.clinic.dto;

import java.math.BigDecimal;
import java.util.List;

public record StatsResponse(List<DailyCount> consultationsPerDay, BigDecimal revenue, long unpaidFactures,
                            double cancellationRate, List<Ranking> topDoctors, List<Ranking> topSpecialties) {
}
