package tn.fst.clinic.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import tn.fst.clinic.enums.FactureStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "factures")
@Getter
@Setter
@NoArgsConstructor
public class Facture {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 30)
    private String factureNumber;

    @Column(nullable = false)
    private LocalDate issueDate;

    @Column(nullable = false, precision = 12, scale = 3)
    private BigDecimal subtotal = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 3)
    private BigDecimal taxAmount = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 3)
    private BigDecimal insuranceAmount = BigDecimal.ZERO;

    /** Reste à la charge du patient : subtotal + taxAmount - insuranceAmount. */
    @Column(nullable = false, precision = 12, scale = 3)
    private BigDecimal totalAmount = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private FactureStatus status = FactureStatus.UNPAID;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "consultation_id", nullable = false, unique = true)
    private Consultation consultation;

    @OneToMany(mappedBy = "facture", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<FactureItem> items = new ArrayList<>();

    @OneToMany(mappedBy = "facture")
    private List<Payment> payments = new ArrayList<>();

    public void addItem(FactureItem item) {
        item.setFacture(this);
        items.add(item);
    }

    public BigDecimal computeTotal() {
        items.forEach(FactureItem::computeLineTotal);
        subtotal = items.stream().map(FactureItem::getLineTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        totalAmount = subtotal.add(taxAmount).subtract(insuranceAmount);
        return totalAmount;
    }

    public BigDecimal getPaidAmount() {
        return payments.stream().map(Payment::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public BigDecimal getBalance() {
        return totalAmount.subtract(getPaidAmount());
    }

    public void refreshStatus() {
        if (status == FactureStatus.CANCELLED) {
            return;
        }
        if (getBalance().signum() <= 0) {
            status = FactureStatus.PAID;
        } else if (getPaidAmount().signum() > 0) {
            status = FactureStatus.PARTIALLY_PAID;
        } else {
            status = FactureStatus.UNPAID;
        }
    }
}
