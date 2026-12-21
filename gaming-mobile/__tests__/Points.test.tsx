import React from 'react';
import { AppState, Text, TouchableOpacity } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { fetchLeaderboard } from '../src/api/leaderboard';
import { fetchMatch, fetchMatches, fetchMatchPlayers } from '../src/api/matches';
import { fetchMyTeam } from '../src/api/teams';
import { MatchDetailsScreen } from '../src/screens/home/MatchDetailsScreen';
import { LeaderboardScreen } from '../src/screens/leaderboard/LeaderboardScreen';
import { MatchLeaderboardScreen } from '../src/screens/leaderboard/MatchLeaderboardScreen';
import { MyTeamScreen } from '../src/screens/team/MyTeamScreen';
import type { LeaderboardRow, Match, MatchPlayer } from '../src/types/cricket';

jest.mock('../src/api/matches');
jest.mock('../src/api/teams');
jest.mock('../src/api/leaderboard');
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (effect: () => void) => require('react').useEffect(effect, [effect]),
}));

const MINUTE = 60_000;
const live: Match = {
  id: 1,
  title: 'India vs Australia',
  format: 'T20',
  teamA: { id: 1, name: 'India', shortName: 'IND' },
  teamB: { id: 2, name: 'Australia', shortName: 'AUS' },
  startTimeUtc: new Date(Date.now() - 3600_000).toISOString(),
  status: 'Live',
  scoreSummary: null,
  venue: 'Mumbai',
  tossWinnerId: null,
  noToss: false,
  winnerId: null,
  noWinner: false,
  isFinal: false,
  updatedAtUtc: new Date().toISOString(),
  squadsReady: true,
};
const final: Match = { ...live, status: 'Completed', isFinal: true };
const player = (playerId: number, name: string, points: number, inPlayingXi: boolean | null = true): MatchPlayer => ({
  playerId,
  teamId: 1,
  name,
  role: 'BAT',
  credits: 9,
  inPlayingXi,
  points,
});
const players = [player(1, 'Captain', 96), player(2, 'Vice', 83), player(3, 'Duck', -2), player(4, 'Bench', 0, false)];
const row = (rank: number, name: string, points: number, isMe = false): LeaderboardRow => ({
  rank,
  name,
  points,
  isMe,
});

const navigation = { navigate: jest.fn() };
const props = { navigation, route: { params: { matchId: 1 } } } as any;
let screen: ReactTestRenderer.ReactTestRenderer;
let changeAppState: (state: string) => void;

const open = (element: React.ReactElement) =>
  act(async () => {
    screen = ReactTestRenderer.create(element);
  });
const text = () =>
  screen.root
    .findAllByType(Text)
    .map((node) => [node.props.children].flat().join(''))
    .join('\n');
const tap = (label: string) =>
  act(async () =>
    screen.root
      .findAllByType(TouchableOpacity)
      .find((node) => node.findAllByType(Text).some((t) => t.props.children === label))!
      .props.onPress(),
  );
const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));

beforeEach(() => {
  jest.useFakeTimers();
  jest.resetAllMocks();
  AppState.currentState = 'active';
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_, listener) => {
    changeAppState = listener as (state: string) => void;
    return { remove: jest.fn() } as any;
  });
  jest.mocked(fetchMatch).mockResolvedValue(live);
  jest.mocked(fetchMatchPlayers).mockResolvedValue(players);
  jest.mocked(fetchMyTeam).mockResolvedValue({
    playerIds: [1, 2, 3, 4],
    captainId: 1,
    viceCaptainId: 2,
    totalPoints: 314.5,
    updatedAtUtc: '',
  });
});
afterEach(() => {
  act(() => screen.unmount());
  jest.useRealTimers();
});

describe('My Team', () => {
  test('shows each player with the multiplier, the total, and that it is not final', async () => {
    await open(<MyTeamScreen {...props} />);
    expect(text()).toContain('314.5 points');
    expect(text()).toContain('Points are not final. Last updated');
    expect(text()).toContain('Captain\nC 2x\nIND\n192');
    expect(text()).toContain('Vice\nVC 1.5x\nIND\n124.5');
    expect(text()).toContain('Duck\nIND\n-2');
    expect(text()).toContain('Bench\nIND\n–');
  });

  test('shows no points before the start or after a cancellation', async () => {
    jest.mocked(fetchMatch).mockResolvedValue({ ...live, status: 'Cancelled' });
    await open(<MyTeamScreen {...props} />);
    expect(text()).toContain('No points are given.');
    expect(text()).not.toContain('314.5');
  });
});

describe('refreshing', () => {
  test('updates every minute while live, and stops once the points are final', async () => {
    await open(<MyTeamScreen {...props} />);
    expect(fetchMatch).toHaveBeenCalledTimes(1);
    await wait(MINUTE - 1);
    expect(fetchMatch).toHaveBeenCalledTimes(1);
    jest.mocked(fetchMatch).mockResolvedValue({ ...live, status: 'Completed' });
    await wait(1);
    expect(fetchMatch).toHaveBeenCalledTimes(2);
    jest.mocked(fetchMatch).mockResolvedValue(final);
    await wait(MINUTE);
    expect(fetchMatch).toHaveBeenCalledTimes(3);
    expect(text()).toContain('Final points');
    await wait(5 * MINUTE);
    expect(fetchMatch).toHaveBeenCalledTimes(3);
  });

  test('waits while the app is in the background, and updates at once on return', async () => {
    await open(<MyTeamScreen {...props} />);
    AppState.currentState = 'background';
    await act(async () => changeAppState('background'));
    await wait(5 * MINUTE);
    expect(fetchMatch).toHaveBeenCalledTimes(1);
    AppState.currentState = 'active';
    await act(async () => changeAppState('active'));
    expect(fetchMatch).toHaveBeenCalledTimes(2);
  });

  test('keeps the last points on the screen without internet, then recovers', async () => {
    await open(<MyTeamScreen {...props} />);
    jest.mocked(fetchMatch).mockRejectedValueOnce(new Error('offline'));
    await wait(MINUTE);
    expect(text()).toContain("Couldn't update your team");
    expect(text()).toContain('314.5 points');
    await wait(MINUTE);
    expect(text()).not.toContain("Couldn't update your team");
  });

  test('stops when the screen is closed, and never starts for an upcoming match', async () => {
    jest.mocked(fetchMatch).mockResolvedValue({
      ...live,
      status: 'Upcoming',
      startTimeUtc: new Date(Date.now() + 9 * 3600_000).toISOString(),
    });
    await open(<MyTeamScreen {...props} />);
    await wait(3 * MINUTE);
    expect(fetchMatch).toHaveBeenCalledTimes(1);
    jest.mocked(fetchMatch).mockResolvedValue(live);
    act(() => screen.unmount());
    await open(<MyTeamScreen {...props} />);
    act(() => screen.unmount());
    await wait(3 * MINUTE);
    expect(fetchMatch).toHaveBeenCalledTimes(2);
  });
});

test('Match Details shows points, toss and winner once started, and opens the leaderboard', async () => {
  jest.mocked(fetchMatch).mockResolvedValue({ ...final, tossWinnerId: 2, noWinner: true });
  await open(<MatchDetailsScreen {...props} />);
  expect(text()).toContain('Toss won by Australia');
  expect(text()).toContain('No winner');
  expect(text()).toContain('BAT\nCaptain\n96');
  expect(text()).toContain('BAT\nBench\n–');
  expect(text()).toContain('Final points');
  await tap('Leaderboard');
  expect(navigation.navigate).toHaveBeenCalledWith('MatchLeaderboard', { matchId: 1 });
});

test('Match Details says when points are not final, also after the match is completed', async () => {
  await open(<MatchDetailsScreen {...props} />);
  expect(text()).toContain('Points are not final. Last updated');
  jest.mocked(fetchMatch).mockResolvedValue({ ...final, isFinal: false });
  await wait(MINUTE);
  expect(text()).toContain('Completed');
  expect(text()).toContain('Points are not final. Last updated');
});

describe('leaderboard', () => {
  test('shows shared ranks and marks the own row', async () => {
    const rows = [row(1, 'Asha', 489), row(1, 'Ravi', 489, true), row(3, 'Player 7', 398.5)];
    jest.mocked(fetchLeaderboard).mockResolvedValue({ joined: 3, match: live, rows });
    await open(<MatchLeaderboardScreen {...props} />);
    expect(text()).toContain('3 users have joined');
    expect(text()).toContain('1\nAsha\n489\n1\nRavi (you)\n489\n3\nPlayer 7\n398.5');
    expect(text()).not.toContain("don't have a team");
  });

  test('before the start it only shows how many joined', async () => {
    const upcoming: Match = {
      ...live,
      status: 'Upcoming',
      startTimeUtc: new Date(Date.now() + 3600_000).toISOString(),
    };
    jest.mocked(fetchLeaderboard).mockResolvedValue({ joined: 1, match: upcoming, rows: [] });
    await open(<MatchLeaderboardScreen {...props} />);
    expect(text()).toContain('1 user has joined');
    expect(text()).toContain('No ranks yet');
  });

  test('the tab lists started matches only, live first, and switches between them', async () => {
    const done = { ...final, id: 2, teamA: { ...live.teamA, shortName: 'NZ' } };
    jest
      .mocked(fetchMatches)
      .mockImplementation(async (status) =>
        status === 'Live'
          ? [live]
          : [{ ...live, id: 3, status: 'Cancelled', teamA: { ...live.teamA, shortName: 'SL' } }, done],
      );
    jest.mocked(fetchLeaderboard).mockImplementation(async (id) => ({
      joined: 1,
      match: id === 1 ? live : done,
      rows: [row(1, `Winner of ${id}`, 10)],
    }));
    await open(<LeaderboardScreen />);
    expect(text()).toMatch(/IND v AUS · .+\n(.*\n)*NZ v AUS/);
    expect(text()).not.toContain('SL v AUS');
    expect(text()).toContain('Winner of 1');
    expect(text()).toContain("You don't have a team in this match.");
    const label = text()
      .split('\n')
      .find((line) => line.startsWith('NZ v AUS'))!;
    await tap(label);
    expect(text()).toContain('Winner of 2');
    expect(text()).not.toContain('Winner of 1');
  });

  test('the tab explains an empty list and offers a retry when offline', async () => {
    jest.mocked(fetchMatches).mockRejectedValue(new Error('offline'));
    await open(<LeaderboardScreen />);
    expect(text()).toContain("Couldn't load matches");
    jest.mocked(fetchMatches).mockResolvedValue([]);
    await tap('Try again');
    expect(text()).toContain('No leaderboards yet');
  });
});
