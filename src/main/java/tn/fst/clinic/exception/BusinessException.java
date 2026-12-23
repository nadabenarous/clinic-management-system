package tn.fst.clinic.exception;

/** Violation d'une règle métier (HTTP 409). */
public class BusinessException extends RuntimeException {
    public BusinessException(String message) {
        super(message);
    }
}
