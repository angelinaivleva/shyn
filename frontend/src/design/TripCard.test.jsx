import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { TripCard } from './TripCard.jsx';
import { buildRidges } from '../art/RidgeArt.jsx';
import { exhibitNo, formatAltitude, formatDate } from './format.js';

const base = {
  id: 7, title: 'Kolsai Lakes', region: 'Kolsai', startDate: '2027-01-10', difficulty: 3,
  maxAltitudeM: 2850, distanceKm: 16.5, maxParticipants: 10, confirmedCount: 6, waitlistCount: 0,
  availableSeats: 4, full: false, past: false, myStatus: null, myWaitlistPosition: null,
  elevationProfile: [1800, 2100, 2500, 2850, 2400], guide: { id: 2, displayName: 'Daniyar Guide' },
};

const renderCard = (over = {}) => render(
  <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><TripCard trip={{ ...base, ...over }} index={0} /></MemoryRouter>,
);

describe('TripCard', () => {
  it('renders exhibit number, title, altitude, link and open seats', () => {
    renderCard();
    expect(screen.getByText('EXHIBIT 07 — KOLSAI LAKES')).toBeInTheDocument();
    expect(screen.getByText('2 850 M')).toBeInTheDocument();
    expect(screen.getByText('10 JAN 2027')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: /Exhibit 07: Kolsai Lakes/ });
    expect(link).toHaveAttribute('href', '/trips/7');
    expect(screen.getByTestId('trip-status')).toHaveTextContent('4 SEATS LEFT');
    expect(screen.getByRole('img', { name: /Difficulty 3 of 5/ })).toBeInTheDocument();
  });

  it('shows full with waitlist count', () => {
    renderCard({ availableSeats: 0, full: true, confirmedCount: 10, waitlistCount: 2 });
    expect(screen.getByTestId('trip-status')).toHaveTextContent('FULL — WAITLIST 2');
  });

  it('shows closed when past', () => {
    renderCard({ past: true });
    expect(screen.getByTestId('trip-status')).toHaveTextContent('CLOSED');
  });

  it("shows YOU'RE IN when confirmed", () => {
    renderCard({ myStatus: 'CONFIRMED' });
    expect(screen.getByTestId('trip-status')).toHaveTextContent("YOU'RE IN");
  });

  it('shows waitlist position when waitlisted', () => {
    renderCard({ myStatus: 'WAITLISTED', myWaitlistPosition: 3, full: true, availableSeats: 0 });
    expect(screen.getByTestId('trip-status')).toHaveTextContent('WAITLIST #3');
  });
});

describe('RidgeArt + format', () => {
  it('is deterministic for the same input', () => {
    const a = buildRidges([1, 5, 3, 9, 2], 7);
    const b = buildRidges([1, 5, 3, 9, 2], 7);
    expect(a).toEqual(b);
    expect(buildRidges([1, 5, 3, 9, 2], 8)).not.toEqual(a);
    expect(a.layers).toHaveLength(4);
  });
  it('formats helpers', () => {
    expect(exhibitNo(7)).toBe('07');
    expect(exhibitNo(123)).toBe('123');
    expect(formatAltitude(4376)).toBe('4 376 M');
    expect(formatDate('2026-12-14T20:30:00Z')).toBe('15 DEC 2026');
  });
});
