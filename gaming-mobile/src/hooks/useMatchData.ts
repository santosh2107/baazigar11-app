import { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { Match } from '../types/cricket';
import { pointsCanChange } from '../utils/points';

const REFRESH_MS = 60_000;

/**
 * Loads data that belongs to a match, and keeps it fresh while the screen is open: once a minute until the
 * points are final, and again when the user comes back. If an update fails, the last data stays on the screen.
 * Pass a `fetchData` made with useCallback.
 */
export function useMatchData<T extends { match: Match }>(fetchData: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    const request = ++latestRequest.current;
    try {
      const result = await fetchData();
      if (request !== latestRequest.current) return;
      setData(result);
      setFailed(false);
    } catch {
      if (request === latestRequest.current) setFailed(true);
    }
  }, [fetchData]);

  useFocusEffect(
    useCallback(() => {
      load();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') load();
      });
      return () => subscription.remove();
    }, [load]),
  );

  const keepsChanging = data !== null && pointsCanChange(data.match);
  useFocusEffect(
    useCallback(() => {
      if (!keepsChanging) return;
      const timer = setInterval(() => {
        if (AppState.currentState === 'active') load();
      }, REFRESH_MS);
      return () => clearInterval(timer);
    }, [keepsChanging, load]),
  );

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return { data, failed, refreshing, load, refresh };
}
