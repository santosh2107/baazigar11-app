import type { Match } from '../types/cricket';
import { pointsCanChange } from '../utils/points';
import { useScreenData } from './useScreenData';

/** For data of one match: updates once a minute from the start until the points are final. */
export function useMatchData<T extends { match: Match }>(fetchData: () => Promise<T>) {
  return useScreenData(fetchData, ({ match }) => pointsCanChange(match));
}
