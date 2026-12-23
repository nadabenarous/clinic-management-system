package tn.fst.clinic.service;

import tn.fst.clinic.dto.PersonFields;
import tn.fst.clinic.entity.Person;

final class PersonMapper {

    private PersonMapper() {
    }

    static void copy(PersonFields source, Person target) {
        target.setFirstName(source.firstName());
        target.setLastName(source.lastName());
        target.setPhone(source.phone());
        target.setEmail(source.email());
    }
}
