package kz.shyn.repository;

import kz.shyn.entity.Registration;
import kz.shyn.entity.RegistrationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface RegistrationRepository extends JpaRepository<Registration, Long> {

    Optional<Registration> findByUserIdAndTripId(Long userId, Long tripId);

    long countByTripIdAndStatus(Long tripId, RegistrationStatus status);

    long countByStatus(RegistrationStatus status);

    /** Head of the waitlist: the oldest WAITLISTED registration (FIFO, id breaks ties). */
    Optional<Registration> findFirstByTripIdAndStatusOrderByCreatedAtAscIdAsc(Long tripId, RegistrationStatus status);

    /** Number of waitlisted registrations queued before the given one; position = result + 1. */
    @Query("select count(r) from Registration r where r.trip.id = :tripId and r.status = kz.shyn.entity.RegistrationStatus.WAITLISTED "
            + "and r.id <> :id and (r.createdAt < :createdAt or (r.createdAt = :createdAt and r.id < :id))")
    long countWaitlistedAhead(@Param("tripId") Long tripId, @Param("createdAt") Instant createdAt, @Param("id") Long id);

    /** Per-trip counts grouped by status, used to avoid N+1 queries on list pages. Rows: [tripId, status, count]. */
    @Query("select r.trip.id, r.status, count(r) from Registration r where r.trip.id in :tripIds group by r.trip.id, r.status")
    List<Object[]> countByTripIdsGrouped(@Param("tripIds") Collection<Long> tripIds);

    @Query("select r from Registration r where r.user.id = :userId and r.trip.id in :tripIds and r.status <> kz.shyn.entity.RegistrationStatus.CANCELLED")
    List<Registration> findActiveForUserAndTrips(@Param("userId") Long userId, @Param("tripIds") Collection<Long> tripIds);

    @Query("select r from Registration r join fetch r.trip t join fetch t.guide where r.user.id = :userId "
            + "and r.status <> kz.shyn.entity.RegistrationStatus.CANCELLED order by t.startDate asc")
    List<Registration> findActiveByUser(@Param("userId") Long userId);

    @Query("select r from Registration r join fetch r.user where r.trip.id = :tripId "
            + "and r.status <> kz.shyn.entity.RegistrationStatus.CANCELLED order by r.status asc, r.createdAt asc, r.id asc")
    List<Registration> findActiveByTrip(@Param("tripId") Long tripId);
}
