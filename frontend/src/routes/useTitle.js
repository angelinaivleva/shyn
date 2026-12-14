import { useEffect } from 'react';

export default function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} — Shyn` : 'Shyn — hiking expeditions';
  }, [title]);
}
