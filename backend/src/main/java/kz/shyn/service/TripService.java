package kz.shyn.service;

import jakarta.persistence.criteria.Predicate;
import kz.shyn.dto.PageResponse;
import kz.shyn.dto.TripRequest;
import kz.shyn.dto.TripResponse;
import kz.shyn.entity.RegistrationStatus;
import kz.shyn.entity.Trip;
import kz.shyn.entity.User;
import kz.shyn.exception.ConflictException;
import kz.shyn.exception.ForbiddenException;
import kz.shyn.exception.NotFoundException;
import kz.shyn.exception.UnauthorizedException;
import kz.shyn.mapper.TripMapper;
import kz.shyn.repository.RegistrationRepository;
import kz.shyn.repository.TripRepository;
import kz.shyn.repository.UserRepository;
import kz.shyn.security.AuthUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/** Trip catalogue: search, CRUD and the ownership / capacity rules around it. */
@Service
public class TripService {
    private final TripRepository tripRepository;
    private final UserRepository userRepository;
    private final RegistrationRepository registrationRepository;
    private final RegistrationService registrationService;
    private final TripResponseAssembler assembler;
    private final TripMapper tripMapper;
    private final TimeService timeService;

    public TripService(TripRepository tripRepository, UserRepository userRepository,
                       RegistrationRepository registrationRepository, RegistrationService registrationService,
                       TripResponseAssembler assembler, TripMapper tripMapper, TimeService timeService) {
        this.tripRepository = tripRepository;
        this.userRepository = userRepository;
        this.registrationRepository = registrationRepository;
        this.registrationService = registrationService;
        this.assembler = assembler;
        this.tripMapper = tripMapper;
        this.timeService = timeService;
    }

    /** Search criteria for {@link #search}. Null fields are ignored. */
    public record TripQuery(String q, String region, Integer difficulty, LocalDate dateFrom,
                            boolean mine, boolean includePast, String sort, int page, int size) {
    }

    /**
     * Filtered, sorted, paginated trip list. Past trips are hidden unless requested or when
     * a guide lists their own trips.
     *
     * @param query criteria
     * @param actor current user or null
     * @return page envelope
     */
    @Transactional(readOnly = true)
    public PageResponse<TripResponse> search(TripQuery query, AuthUser actor) {
        if (query.mine() && actor == null) {
            throw new UnauthorizedException("Log in to see your own trips");
        }
        int size = Math.min(Math.max(query.size(), 1), 50);
        PageRequest pageable = PageRequest.of(Math.max(query.page(), 0), size, sortOf(query.sort()));
        Page<Trip> page = tripRepository.findAll(specification(query, actor), pageable);
        Long userId = actor == null ? null : actor.id();
        return PageResponse.of(page, assembler.toResponses(page.getContent(), userId));
    }

    /**
     * @param id    trip id
     * @param actor current user or null
     * @return trip details
     */
    @Transactional(readOnly = true)
    public TripResponse get(Long id, AuthUser actor) {
        Trip trip = tripRepository.findById(id).orElseThrow(() -> new NotFoundException("Trip not found"));
        return assembler.toResponse(trip, actor == null ? null : actor.id());
    }

    /**
     * Creates a trip owned by the current guide (or admin).
     *
     * @param request validated trip data
     * @param actor   guide or admin
     * @return created trip
     */
    @Transactional
    public TripResponse create(TripRequest request, AuthUser actor) {
        User guide = userRepository.findById(actor.id()).orElseThrow(() -> new NotFoundException("User not found"));
        Trip trip = new Trip();
        tripMapper.apply(request, trip);
        trip.setGuide(guide);
        trip.setCreatedAt(timeService.now());
        trip.setUpdatedAt(timeService.now());
        return assembler.toResponse(tripRepository.save(trip), actor.id());
    }

    /**
     * Updates the actor's own trip. Capacity cannot drop below the confirmed count (R8);
     * raising it promotes people from the waitlist.
     *
     * @param id      trip id
     * @param request validated data
     * @param actor   current user
     * @return updated trip
     * @throws ForbiddenException when the actor does not own the trip
     * @throws ConflictException  when the new capacity is below the confirmed count
     */
    @Transactional
    public TripResponse update(Long id, TripRequest request, AuthUser actor) {
        Trip trip = tripRepository.findByIdForUpdate(id).orElseThrow(() -> new NotFoundException("Trip not found"));
        if (!trip.getGuide().getId().equals(actor.id())) {
            throw new ForbiddenException("You can only edit your own trips");
        }
        long confirmed = registrationRepository.countByTripIdAndStatus(id, RegistrationStatus.CONFIRMED);
        if (request.maxParticipants() < confirmed) {
            throw new ConflictException("Cannot reduce capacity to " + request.maxParticipants() + ": "
                    + confirmed + " participants are already confirmed");
        }
        tripMapper.apply(request, trip);
        trip.setUpdatedAt(timeService.now());
        tripRepository.saveAndFlush(trip);
        registrationService.fillFreeSeats(trip);
        return assembler.toResponse(trip, actor.id());
    }

    /**
     * Deletes a trip (registrations cascade). Allowed for the owner and for admins.
     *
     * @param id    trip id
     * @param actor current user
     */
    @Transactional
    public void delete(Long id, AuthUser actor) {
        Trip trip = tripRepository.findById(id).orElseThrow(() -> new NotFoundException("Trip not found"));
        if (!actor.isAdmin() && !trip.getGuide().getId().equals(actor.id())) {
            throw new ForbiddenException("You can only delete your own trips");
        }
        tripRepository.delete(trip);
    }

    private Specification<Trip> specification(TripQuery query, AuthUser actor) {
        LocalDate today = timeService.today();
        return (root, cq, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (query.q() != null && !query.q().isBlank()) {
                String like = "%" + query.q().trim().toLowerCase() + "%";
                predicates.add(cb.or(cb.like(cb.lower(root.get("title")), like),
                        cb.like(cb.lower(root.get("region")), like),
                        cb.like(cb.lower(root.get("description")), like)));
            }
            if (query.region() != null && !query.region().isBlank()) {
                predicates.add(cb.equal(cb.lower(root.get("region")), query.region().trim().toLowerCase()));
            }
            if (query.difficulty() != null) {
                predicates.add(cb.equal(root.get("difficulty"), query.difficulty()));
            }
            if (query.dateFrom() != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("startDate"), query.dateFrom()));
            }
            if (query.mine()) {
                predicates.add(cb.equal(root.get("guide").get("id"), actor.id()));
            } else if (!query.includePast()) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("startDate"), today));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private static Sort sortOf(String sort) {
        Sort byId = Sort.by("id");
        if (sort == null) {
            return Sort.by("startDate").ascending().and(byId);
        }
        return switch (sort) {
            case "date_desc" -> Sort.by("startDate").descending().and(byId);
            case "difficulty_asc" -> Sort.by("difficulty").ascending().and(Sort.by("startDate")).and(byId);
            case "difficulty_desc" -> Sort.by("difficulty").descending().and(Sort.by("startDate")).and(byId);
            case "title_asc" -> Sort.by("title").ascending().and(byId);
            default -> Sort.by("startDate").ascending().and(byId);
        };
    }
}
