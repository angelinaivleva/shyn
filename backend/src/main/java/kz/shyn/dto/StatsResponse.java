package kz.shyn.dto;

public record StatsResponse(long totalUsers, long hikers, long guides, long admins, long blockedUsers,
                            long totalTrips, long upcomingTrips, long confirmedRegistrations, long waitlistedRegistrations) {
}
