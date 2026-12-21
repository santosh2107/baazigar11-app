import { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

const REFRESH_MS = 60_000;

/**
 * Loads what a screen shows, and loads it again when the user comes back to the screen or the app. If an update
 * fails, the last data stays on the screen. While `keepsChanging` says so, it also updates once a minute.
 * Pass a `fetchData` that stays the same function, for example one made with useCallback.
 */
export function useScreenData<T>(fetchData: () => Promise<T>, keepsChanging: (data: T) => boolean = () => false) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const latestRequest = useRef(0);

  /** Shows data that is newer than any request still on its way, such as the answer to a save. */
  const show = useCallback((fresh: T) => {
    latestRequest.current++;
    setData(fresh);
    setFailed(false);
  }, []);

  const load = useCallback(async () => {
    const request = ++latestRequest.current;
    try {
      const result = await fetchData();
      if (request === latestRequest.current) show(result);
    } catch {
      if (request === latestRequest.current) setFailed(true);
    }
  }, [fetchData, show]);

  useFocusEffect(
    useCallback(() => {
      load();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') load();
      });
      return () => subscription.remove();
    }, [load]),
  );

  const isChanging = data !== null && keepsChanging(data);
  useFocusEffect(
    useCallback(() => {
      if (!isChanging) return;
      const timer = setInterval(() => {
        if (AppState.currentState === 'active') load();
      }, REFRESH_MS);
      return () => clearInterval(timer);
    }, [isChanging, load]),
  );

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return { data, failed, refreshing, show, load, refresh };
}
