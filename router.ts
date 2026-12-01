import { useEffect, useState } from 'react';

export const ROUTES = ['home', 'gpa', 'cgpa', 'dashboard', 'scale', 'about'] as const;
export type Route = (typeof ROUTES)[number];

function parse(): Route {
  const h = window.location.hash.replace(/^#\/?/, '');
  return (ROUTES as readonly string[]).includes(h) ? (h as Route) : 'home';
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(parse);
  useEffect(() => {
    const onChange = () => { setRoute(parse()); window.scrollTo({ top: 0 }); };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

export const navigate = (r: Route) => { window.location.hash = `/${r}`; };
export const hrefFor = (r: Route) => `#/${r}`;
