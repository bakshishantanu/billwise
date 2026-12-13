import { useLocation, useSearchParams } from 'react-router';

/**
 * What the address asks this page for: a tab, filters, a page of a list.
 * Changing it stays on the page, so the scroll position and the way back are kept.
 * @returns {ReturnType<typeof useSearchParams>}
 */
export function useAddressSearch() {
  const { state } = useLocation();
  const [search, setSearch] = useSearchParams();
  return [search, (next, options) => setSearch(next, { preventScrollReset: true, state, ...options })];
}
