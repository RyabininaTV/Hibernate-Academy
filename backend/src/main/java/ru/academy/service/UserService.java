package ru.academy.service;

import jakarta.validation.Valid;
import java.util.List;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import ru.academy.dto.Inputs.*;
import ru.academy.dto.Views;
import ru.academy.dto.Views.*;
import ru.academy.entity.Profile;
import ru.academy.entity.User;
import ru.academy.exception.BusinessException;
import ru.academy.repository.ProfileRepository;
import ru.academy.repository.UserRepository;

@Service
@Validated
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class UserService {
    private final UserRepository users;
    private final ProfileRepository profiles;
    private final References refs;

    public List<UserView> list() { return users.findAll().stream().map(Views::user).toList(); }
    public UserView get(Long id) { return Views.user(refs.user(id)); }
    @Transactional
    public UserView create(@Valid UserInput input) {
        var u = new User();
        apply(u, input);
        return Views.user(users.saveAndFlush(u));
    }
    @Transactional
    public UserView update(Long id, @Valid UserInput input) {
        var u = refs.user(id);
        if (u.getRole() != input.role() && (!u.getCoursesTaught().isEmpty() || !u.getEnrollments().isEmpty())) {
            throw BusinessException.conflict("Нельзя менять роль пользователя с курсами или записями");
        }
        apply(u, input);
        return Views.user(u);
    }
    private void apply(User u, UserInput input) {
        var email = input.email().trim().toLowerCase(Locale.ROOT);
        if ((u.getEmail() == null || !u.getEmail().equals(email)) && users.existsByEmailIgnoreCase(email)) {
            throw BusinessException.conflict("Email уже используется");
        }
        u.setName(input.name().trim());
        u.setEmail(email);
        u.setRole(input.role());
    }
    @Transactional
    public void delete(Long id) {
        users.delete(refs.user(id));
        users.flush();
    }
    public ProfileView profile(Long id) {
        var p = refs.user(id).getProfile();
        if (p == null) { throw BusinessException.missing("Профиль"); }
        return new ProfileView(p.getId(), id, p.getBio(), p.getAvatarUrl());
    }
    @Transactional
    public ProfileView saveProfile(Long id, @Valid ProfileInput input) {
        var u = refs.user(id);
        var p = u.getProfile() == null ? new Profile() : u.getProfile();
        p.setUser(u);
        p.setBio(input.bio());
        p.setAvatarUrl(input.avatarUrl());
        profiles.saveAndFlush(p);
        u.setProfile(p);
        return new ProfileView(p.getId(), id, p.getBio(), p.getAvatarUrl());
    }
}
