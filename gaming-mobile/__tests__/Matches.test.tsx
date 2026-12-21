import React from 'react';
import { Text, TouchableOpacity } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { fetchMatch, fetchMatches, fetchMatchPlayers } from '../src/api/matches';
import { HomeScreen } from '../src/screens/home/HomeScreen';
import { MatchDetailsScreen } from '../src/screens/home/MatchDetailsScreen';
import type { Match, MatchStatus } from '../src/types/cricket';

const mockNavigate = jest.fn();
jest.mock('../src/api/matches');
jest.mock('../src/api/teams', () => ({ fetchMyTeam: jest.fn().mockResolvedValue(null) }));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
  useFocusEffect: (effect: () => void) => require('react').useEffect(effect, [effect]),
}));

const match = (status: MatchStatus, id = 1): Match => ({
  id,
  title: `Match ${id}`,
  format: 'T20',
  teamA: { id: 1, name: 'India', shortName: 'IND' },
  teamB: { id: 2, name: 'Australia', shortName: 'AUS' },
  startTimeUtc: new Date(Date.now() + 50.5 * 3600 * 1000).toISOString(),
  status,
  scoreSummary: null,
  venue: 'Mumbai',
  tossWinnerId: null,
  noToss: false,
  winnerId: null,
  noWinner: false,
  isFinal: false,
  updatedAtUtc: new Date().toISOString(),
  squadsReady: false,
});

let screen: ReactTestRenderer.ReactTestRenderer;
const render = (element: React.ReactElement) =>
  act(async () => {
    screen = ReactTestRenderer.create(element);
  });
const text = () =>
  screen.root
    .findAllByType(Text)
    .map((node) => [node.props.children].flat().join(''))
    .join('\n');
const tap = (label: string) =>
  act(async () => {
    const target = screen.root
      .findAllByType(TouchableOpacity)
      .find((node) => node.findAllByType(Text).some((t) => t.props.children === label));
    target!.props.onPress();
  });
const details = <MatchDetailsScreen route={{ params: { matchId: 1 } } as any} navigation={{} as any} />;

afterEach(() => act(() => screen.unmount()));

test('Home starts on Upcoming and opens the tapped match', async () => {
  jest.mocked(fetchMatches).mockResolvedValue([match('Upcoming', 7)]);
  await render(<HomeScreen />);
  expect(fetchMatches).toHaveBeenCalledWith('Upcoming');
  expect(text()).toContain('Starts in 2d 2h');
  await tap('Match 7');
  expect(mockNavigate).toHaveBeenCalledWith('MatchDetails', { matchId: 7 });
});

test('Home ignores a slow answer for a tab the user has left', async () => {
  let finishUpcoming: (matches: Match[]) => void = () => {};
  jest.mocked(fetchMatches).mockImplementation((status) =>
    status === 'Upcoming'
      ? new Promise((resolve) => {
          finishUpcoming = resolve;
        })
      : Promise.resolve([match('Cancelled', 9)]),
  );
  await render(<HomeScreen />);
  await tap('Completed');
  await act(async () => finishUpcoming([match('Upcoming', 7)]));
  expect(text()).toContain('Match 9');
  expect(text()).toContain('Cancelled');
  expect(text()).not.toContain('Match 7');
});

test('Match Details says when players are not announced', async () => {
  jest.mocked(fetchMatch).mockResolvedValue(match('Upcoming'));
  jest.mocked(fetchMatchPlayers).mockResolvedValue([]);
  await render(details);
  expect(text()).toContain('Players not announced yet');
});

test('Match Details lists players with role and credits before the start', async () => {
  jest.mocked(fetchMatch).mockResolvedValue(match('Upcoming'));
  jest
    .mocked(fetchMatchPlayers)
    .mockResolvedValue([
      { playerId: 5, teamId: 1, name: 'Jasprit Bumrah', role: 'BOWL', credits: 10, inPlayingXi: null, points: 0 },
    ]);
  await render(details);
  expect(text()).toContain('BOWL\nJasprit Bumrah\n10.0');
  expect(text()).toContain('Starts in');
  expect(text()).not.toContain('Last updated');
});

test('Match Details can retry after a failed load', async () => {
  jest.mocked(fetchMatch).mockRejectedValueOnce(new Error('offline')).mockResolvedValue(match('Upcoming'));
  jest.mocked(fetchMatchPlayers).mockResolvedValue([]);
  await render(details);
  expect(text()).toContain("Couldn't load this match");
  await tap('Try again');
  expect(text()).toContain('India');
});
