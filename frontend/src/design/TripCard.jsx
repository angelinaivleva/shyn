import React from 'react';
import { Link } from 'react-router-dom';
import { RidgeArt } from '../art/RidgeArt.jsx';
import { DifficultyScale } from './DifficultyScale.jsx';
import { exhibitNo, formatAltitude, formatDate, formatDistance } from './format.js';

/** Returns {text, muted} describing the trip's state for the current user. */
export function tripStatus(trip = {}) {
  if (trip.myStatus === 'CONFIRMED') return { text: "YOU'RE IN", muted: false };
  if (trip.myStatus === 'WAITLISTED') {
    return { text: trip.myWaitlistPosition ? `WAITLIST #${trip.myWaitlistPosition}` : 'WAITLISTED', muted: false };
  }
  if (trip.past) return { text: 'CLOSED', muted: true };
  if (trip.full || trip.availableSeats === 0) return { text: `FULL — WAITLIST ${trip.waitlistCount ?? 0}`, muted: false };
  const n = trip.availableSeats ?? Math.max(0, (trip.maxParticipants ?? 0) - (trip.confirmedCount ?? 0));
  return { text: `${n} ${n === 1 ? 'SEAT' : 'SEATS'} LEFT`, muted: false };
}

export function TripCard({ trip, index }) {
  if (!trip) return null;
  const no = exhibitNo(trip.id);
  const title = String(trip.title || 'Untitled').toUpperCase();
  const status = tripStatus(trip);
  const date = formatDate(trip.startDate);
  const alt = formatAltitude(trip.maxAltitudeM);
  const label = `Exhibit ${no}: ${trip.title}. ${trip.region || ''}, ${date}. Max altitude ${alt}. Difficulty ${trip.difficulty} of 5. ${status.text}.`;
  return (
    <Link to={`/trips/${trip.id}`} className="trip-card" aria-label={label} data-index={index}>
      <div className="trip-card__exhibit mono">
        <span>EXHIBIT {no} — {title}</span>
        {index !== undefined && <span className="muted" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>}
      </div>
      <div className="trip-card__art">
        <RidgeArt profile={trip.elevationProfile} seed={trip.id} title={trip.title} decorative />
      </div>
      <div className="trip-card__meta">
        <h3 className="trip-card__title">{trip.title}</h3>
        <span className="trip-card__alt">{alt}</span>
      </div>
      <div className="trip-card__facts mono">
        <span>{date}</span>
        {trip.region && <span>{trip.region}</span>}
        {trip.distanceKm != null && <span>{formatDistance(trip.distanceKm)}</span>}
        {trip.guide?.displayName && <span>Guide {trip.guide.displayName}</span>}
      </div>
      <div className="trip-card__foot">
        <DifficultyScale value={trip.difficulty} />
        <span className={`status-label${status.muted ? ' status-label--muted' : ''}`} data-testid="trip-status">{status.text}</span>
      </div>
    </Link>
  );
}

export default TripCard;
