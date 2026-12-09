import { useCallback, useEffect, useRef, useState, type DependencyList } from "react";
import type { ApiError } from "./api";

export interface ApiDataState<T> {
  data: T | null;
  loading: boolean;
  error: ApiError | Error | null;
}

export interface ApiDataResult<T> extends ApiDataState<T> {
  reload: () => () => void;
  setData: (data: T | null) => void;
}

/**
 * Load data from the API and reload on demand.
 * const { data, loading, error, reload } = useApiData(() => api.get<School[]>("/schools"), []);
 */
export function useApiData<T>(loader: () => Promise<T> | T, deps: DependencyList = []): ApiDataResult<T> {
  const [state, setState] = useState<ApiDataState<T>>({ data: null, loading: true, error: null });
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  const reload = useCallback(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: null }));
    Promise.resolve(loaderRef.current())
      .then((data) => !cancelled && setState({ data, loading: false, error: null }))
      .catch((error: ApiError | Error) => !cancelled && setState((s) => ({ ...s, loading: false, error })));
    return () => {
      cancelled = true;
    };
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(reload, deps);

  return { ...state, reload, setData: (data) => setState((s) => ({ ...s, data })) };
}

/** Debounce a changing value (e.g. a search box). */
export function useDebounced<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}
