import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

/** Mobile sidebar drawer state — auto-closes whenever the route changes. */
export function useMobileNav() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => { setOpen(false); }, [pathname]);
  // lock body scroll while the drawer is open on mobile
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);
  return { open, setOpen };
}
