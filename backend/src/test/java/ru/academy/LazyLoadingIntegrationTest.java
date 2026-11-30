package ru.academy;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.hibernate.Hibernate;
import org.hibernate.LazyInitializationException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.support.TransactionTemplate;
import ru.academy.dto.Inputs.*;
import ru.academy.entity.Role;
import ru.academy.repository.CourseRepository;
import ru.academy.service.CatalogService;
import ru.academy.service.UserService;

import static org.assertj.core.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
class LazyLoadingIntegrationTest {
    @Autowired CourseRepository courses;
    @Autowired CatalogService catalog;
    @Autowired UserService users;
    @Autowired TransactionTemplate tx;

    private Long fixture() {
        return tx.execute(status -> {
            var suffix = UUID.randomUUID().toString();
            var t = users.create(new UserInput("Teacher", suffix + "@example.org", Role.TEACHER));
            var c = catalog.saveCategory(null, new NamedInput(suffix));
            var course = catalog.createCourse(new CourseInput("Lazy", "", t.id(), c.id(), 8, LocalDate.now(), List.of()));
            catalog.createModule(course.id(), new ModuleInput("Module", "", 1));
            return course.id();
        });
    }
    @Test
    void accessingUninitializedCollectionOutsideSessionThrows() {
        var id = fixture();
        var detached = courses.findById(id).orElseThrow();
        assertThat(Hibernate.isInitialized(detached.getModules())).isFalse();
        assertThatThrownBy(() -> detached.getModules().size()).isInstanceOf(LazyInitializationException.class);
    }
    @Test
    void joinFetchInitializesRequestedCollectionBeforeSessionCloses() {
        var detached = courses.findWithModulesById(fixture()).orElseThrow();
        assertThat(Hibernate.isInitialized(detached.getModules())).isTrue();
        assertThat(detached.getModules()).hasSize(1);
    }
    @Test
    void serviceDtoIsSafeAfterTransactionEnds() {
        var dto = catalog.course(fixture());
        assertThat(dto.modules()).hasSize(1);
        assertThatCode(() -> dto.modules().getFirst().lessons().size()).doesNotThrowAnyException();
    }
}
