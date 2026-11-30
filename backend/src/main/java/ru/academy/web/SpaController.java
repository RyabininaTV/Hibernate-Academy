package ru.academy.web;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/** Маршруты клиента при сборке интерфейса в исполняемый JAR. */
@Controller
public class SpaController {
    @GetMapping({"/courses", "/courses/{id}", "/assignments", "/quizzes", "/students", "/schedule"})
    public String index() { return "forward:/index.html"; }
}
