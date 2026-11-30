package ru.academy.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.academy.entity.Profile;

public interface ProfileRepository extends JpaRepository<Profile, Long> { }
