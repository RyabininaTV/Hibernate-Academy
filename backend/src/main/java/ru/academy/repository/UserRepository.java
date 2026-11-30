package ru.academy.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.academy.entity.User;
import ru.academy.entity.Role;

public interface UserRepository extends JpaRepository<User, Long> {
    boolean existsByEmailIgnoreCase(String email);
    long countByRole(Role role);
}
