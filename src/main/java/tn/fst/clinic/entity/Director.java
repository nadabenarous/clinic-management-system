package tn.fst.clinic.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDate;

@Entity
@Table(name = "directors")
@Getter
@Setter
@NoArgsConstructor
public class Director extends Person {

    @Column(nullable = false, unique = true, length = 50)
    private String employeeNumber;

    private LocalDate hireDate;
}
