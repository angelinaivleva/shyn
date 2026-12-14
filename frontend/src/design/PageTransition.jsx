import React from 'react';
import { useLocation } from 'react-router-dom';

/** Keyed clip/fade on route change. Reduced motion handled in CSS. Must be rendered inside a Router. */
export function PageTransition({ children }) {
  const location = useLocation();
  return (
    <div key={location.pathname} className="page-transition">
      {children}
    </div>
  );
}
export default PageTransition;
