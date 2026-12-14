package kz.shyn.controller;

import io.swagger.v3.oas.annotations.tags.Tag;
import kz.shyn.dto.MyRegistrationResponse;
import kz.shyn.security.AuthUser;
import kz.shyn.service.RegistrationService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/me")
@Tag(name = "Me")
public class MeController {
    private final RegistrationService registrationService;

    public MeController(RegistrationService registrationService) {
        this.registrationService = registrationService;
    }

    @GetMapping("/registrations")
    public List<MyRegistrationResponse> registrations(@AuthenticationPrincipal AuthUser user) {
        return registrationService.myRegistrations(user.id());
    }
}
