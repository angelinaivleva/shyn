package kz.shyn.repository;

import jakarta.persistence.LockModeType;
import kz.shyn.entity.Trip;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Optional;

public interface TripRepository extends JpaRepository<Trip, Long>, JpaSpecificationExecutor<Trip> {

    /**
     * Loads the trip with SELECT ... FOR UPDATE. Every join/leave/capacity change goes through
     * this method, so concurrent transactions on the same trip are serialised (rule R9).
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from Trip t where t.id = :id")
    Optional<Trip> findByIdForUpdate(@Param("id") Long id);

    long countByStartDateGreaterThanEqual(LocalDate date);
}
