package kz.shyn.controller;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import kz.shyn.dto.*;
import kz.shyn.security.AuthUser;
import kz.shyn.service.RegistrationService;
import kz.shyn.service.TripService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/trips")
@Tag(name = "Trips")
public class TripController {
    private final TripService tripService;
    private final RegistrationService registrationService;

    public TripController(TripService tripService, RegistrationService registrationService) {
        this.tripService = tripService;
        this.registrationService = registrationService;
    }

    @GetMapping
    public PageResponse<TripResponse> search(@RequestParam(required = false) String q,
                                             @RequestParam(required = false) String region,
                                             @RequestParam(required = false) Integer difficulty,
                                             @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateFrom,
                                             @RequestParam(defaultValue = "false") boolean mine,
                                             @RequestParam(defaultValue = "false") boolean includePast,
                                             @RequestParam(defaultValue = "date_asc") String sort,
                                             @RequestParam(defaultValue = "0") int page,
                                             @RequestParam(defaultValue = "12") int size,
                                             @AuthenticationPrincipal AuthUser user) {
        return tripService.search(new TripService.TripQuery(q, region, difficulty, dateFrom, mine, includePast,
                sort, page, size), user);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TripResponse create(@Valid @RequestBody TripRequest request, @AuthenticationPrincipal AuthUser user) {
        return tripService.create(request, user);
    }

    @GetMapping("/{id}")
    public TripResponse get(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        return tripService.get(id, user);
    }

    @PutMapping("/{id}")
    public TripResponse update(@PathVariable Long id, @Valid @RequestBody TripRequest request,
                               @AuthenticationPrincipal AuthUser user) {
        return tripService.update(id, request, user);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        tripService.delete(id, user);
    }

    @PostMapping("/{id}/join")
    @ResponseStatus(HttpStatus.CREATED)
    public RegistrationResponse join(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        return registrationService.join(id, user.id());
    }

    @PostMapping("/{id}/leave")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void leave(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        registrationService.leave(id, user.id());
    }

    @GetMapping("/{id}/participants")
    public List<ParticipantResponse> participants(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        return registrationService.participants(id, user);
    }
}
