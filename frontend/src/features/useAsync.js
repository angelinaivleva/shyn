import { useCallback, useEffect, useRef, useState } from 'react';

export default function useAsync(loader, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const seq = useRef(0);
  const run = useCallback(loader, deps);

  const reload = useCallback(() => {
    const id = ++seq.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    return Promise.resolve()
      .then(run)
      .then(
        (data) => {
          if (id === seq.current) setState({ data, error: null, loading: false });
        },
        (error) => {
          if (id === seq.current) setState((s) => ({ ...s, error, loading: false }));
        }
      );
  }, [run]);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(
    () => () => {
      seq.current += 1;
    },
    []
  );

  const setData = useCallback((data) => setState((s) => ({ ...s, data })), []);
  return { ...state, reload, setData };
}
