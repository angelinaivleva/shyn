import React from 'react';
import { Link } from 'react-router-dom';
import { RidgeArt } from '../art/RidgeArt.jsx';
import { DifficultyScale } from './DifficultyScale.jsx';
import { translate, useI18n } from '../i18n/index.jsx';
import { exhibitNo, formatAltitude, formatDate, formatDistance } from './format.js';

/** Translated display label for a region value; unknown regions are shown as-is. */
export function regionName(region, t) {
  if (!region) return '';
  const key = `trips.region.${region}`;
  const label = t(key);
  return label === key ? region : label;
}

const enT = (key, vars) => translate('en', key, vars);

/** Returns {text, muted} describing the trip's state for the current user. */
export function tripStatus(trip = {}, t = enT) {
  if (trip.myStatus === 'CONFIRMED') return { text: t('design.youreIn'), muted: false };
  if (trip.myStatus === 'WAITLISTED') {
    return { text: trip.myWaitlistPosition ? t('design.waitlistPos', { n: trip.myWaitlistPosition }) : t('design.waitlisted'), muted: false };
  }
  if (trip.past) return { text: t('design.closed'), muted: true };
  if (trip.full || trip.availableSeats === 0) return { text: t('design.fullWaitlist', { n: trip.waitlistCount ?? 0 }), muted: false };
  const n = trip.availableSeats ?? Math.max(0, (trip.maxParticipants ?? 0) - (trip.confirmedCount ?? 0));
  return { text: t(n === 1 ? 'design.seatLeft' : 'design.seatsLeft', { n }), muted: false };
}

export function TripCard({ trip, index }) {
  const { t } = useI18n();
  if (!trip) return null;
  const no = exhibitNo(trip.id);
  const title = String(trip.title || t('design.untitled')).toUpperCase();
  const status = tripStatus(trip, t);
  const date = formatDate(trip.startDate);
  const alt = formatAltitude(trip.maxAltitudeM);
  const region = regionName(trip.region, t);
  const label = t('design.cardLabel', { no, title: trip.title, region, date, alt, d: trip.difficulty, status: status.text });
  return (
    <Link to={`/trips/${trip.id}`} className="trip-card" aria-label={label} data-index={index}>
      <div className="trip-card__exhibit mono">
        <span>{t('design.exhibit', { no })} — {title}</span>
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
        {trip.region && <span>{region}</span>}
        {trip.distanceKm != null && <span>{formatDistance(trip.distanceKm)}</span>}
        {trip.guide?.displayName && <span>{t('design.guide', { name: trip.guide.displayName })}</span>}
      </div>
      <div className="trip-card__foot">
        <DifficultyScale value={trip.difficulty} />
        <span className={`status-label${status.muted ? ' status-label--muted' : ''}`} data-testid="trip-status">{status.text}</span>
      </div>
    </Link>
  );
}

export default TripCard;
