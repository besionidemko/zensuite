/** Moves focus to the page content after navigation, so keyboard and screen reader users start there. */
import { useLocation } from '@tanstack/react-router';
import { useEffect, useRef } from 'react';

export function useFocusOnNavigation() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const contentRef = useRef<HTMLElement>(null);
  const previousPathname = useRef(pathname);

  useEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
    contentRef.current?.focus({ preventScroll: true });
  }, [pathname]);
  return contentRef;
}
