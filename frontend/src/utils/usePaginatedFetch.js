import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from './api';

/**
 * usePaginatedFetch
 * Handles debounced search, filters, pagination, and loading state.
 *
 * @param {string} endpoint - base API path e.g. '/repairs'
 * @param {object} initialFilters - initial filter state
 * @param {number} debounceMs - debounce delay for search (default 350ms)
 */
export function usePaginatedFetch(endpoint, initialFilters = {}, debounceMs = 350) {
  const [data, setData] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [page, setPage] = useState(1);
  const [limit] = useState(15);
  const [search, setSearchRaw] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filters, setFilters] = useState(initialFilters);

  // Debounce search input
  const debounceTimer = useRef(null);
  const setSearch = useCallback((val) => {
    setSearchRaw(val);
    clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      setDebouncedSearch(val);
      setPage(1); // reset to page 1 on new search
    }, debounceMs);
  }, [debounceMs]);

  const updateFilter = useCallback((key, val) => {
    setFilters(prev => ({ ...prev, [key]: val }));
    setPage(1);
  }, []);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page,
        limit,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v && v !== 'all'))
      });
      const result = await api.get(`${endpoint}?${params}`);
      setData(result.data);
      setPagination(result.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [endpoint, page, limit, debouncedSearch, filters]);

  useEffect(() => { fetch(); }, [fetch]);

  return {
    data, pagination, loading, error,
    page, setPage,
    search, setSearch,
    filters, updateFilter,
    refetch: fetch,
  };
}
