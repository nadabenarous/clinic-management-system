package tn.fst.clinic.entity;

import org.junit.jupiter.api.Test;
import tn.fst.clinic.enums.FactureStatus;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;

class FactureTest {

    @Test
    void computesTotalBalanceAndStatus() {
        FactureItem item = new FactureItem();
        item.setQuantity(2);
        item.setUnitPrice(new BigDecimal("50"));
        Facture facture = new Facture();
        facture.addItem(item);
        facture.setTaxAmount(new BigDecimal("7"));
        facture.setInsuranceAmount(new BigDecimal("30"));

        assertEquals(0, facture.computeTotal().compareTo(new BigDecimal("77")));

        Payment payment = new Payment();
        payment.setAmount(new BigDecimal("27"));
        facture.getPayments().add(payment);
        facture.refreshStatus();

        assertEquals(0, facture.getBalance().compareTo(new BigDecimal("50")));
        assertEquals(FactureStatus.PARTIALLY_PAID, facture.getStatus());
    }
}
