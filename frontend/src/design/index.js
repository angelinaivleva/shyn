import React from 'react';

export { Button } from './Button.jsx';
export { Field } from './Field.jsx';
export { Select } from './Select.jsx';
export { ConfirmDialog } from './ConfirmDialog.jsx';
export { ToastProvider, useToast } from './Toast.jsx';
export { Loader } from './Loader.jsx';
export { EmptyState } from './EmptyState.jsx';
export { ErrorState } from './ErrorState.jsx';
export { ErrorFallback } from './ErrorFallback.jsx';
export { Pagination } from './Pagination.jsx';
export { TripCard, tripStatus, regionName } from './TripCard.jsx';
export { DifficultyScale } from './DifficultyScale.jsx';
export { ElevationLine } from './ElevationLine.jsx';
export { RoleBadge } from './RoleBadge.jsx';
export { Marquee } from './Marquee.jsx';
export { CursorDot } from './CursorDot.jsx';
export { PageTransition } from './PageTransition.jsx';
export { exhibitNo, formatAltitude, formatDate, formatDateTime, formatDistance, groupDigits } from './format.js';
export { RidgeArt, buildRidges } from '../art/RidgeArt.jsx';
export { HeroFallback } from '../three/HeroFallback.jsx';

/** Lazy 3D hero — wrap in <Suspense fallback={<HeroFallback />}>. Keeps three.js out of the main chunk. */
export const LazyHero3D = React.lazy(() => import('../three/Hero3D.jsx'));
/** Alias so `Hero3D` from the contract also works (lazy). */
export const Hero3D = LazyHero3D;
