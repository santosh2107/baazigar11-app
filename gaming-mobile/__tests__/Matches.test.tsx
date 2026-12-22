import React from 'react';
import { act } from 'react-test-renderer';
import { close, match, open, tap, text } from '../jest/screen';
import { fetchMatch, fetchMatches, fetchMatchPlayers } from '../src/api/matches';
import { HomeScreen } from '../src/screens/home/HomeScreen';
import { MatchDetailsScreen } from '../src/screens/home/MatchDetailsScreen';
import type { Match } from '../src/types/cricket';

const mockNavigate = jest.fn();
jest.mock('../src/api/matches');
jest.mock('../src/api/teams', () => ({ fetchMyTeam: jest.fn().mockResolvedValue(null) }));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
  useFocusEffect: (effect: () => void) => require('react').useEffect(effect, [effect]),
}));

const details = (
  <MatchDetailsScreen {...({ route: { params: { matchId: 1 } }, navigation: { navigate: mockNavigate } } as any)} />
);

afterEach(close);

test('Home starts on Upcoming and opens the tapped match', async () => {
  jest.mocked(fetchMatches).mockResolvedValue([match({ id: 7, title: 'Match 7' })]);
  await open(<HomeScreen />);
  expect(fetchMatches).toHaveBeenCalledWith('Upcoming');
  expect(text()).toContain('Starts in 2d 2h');
  await tap('Match 7');
  expect(mockNavigate).toHaveBeenLastCalledWith('MatchDetails', { matchId: 7 });
  await tap('Predict');
  await tap('Match 7');
  expect(mockNavigate).toHaveBeenLastCalledWith('Predict', { matchId: 7 });
});

test('Home asks again when a listed match reaches its start time, so it moves to Live by itself', async () => {
  jest.useFakeTimers();
  try {
    jest.mocked(fetchMatches).mockClear();
    const soon = match({ id: 7, title: 'Match 7', startTimeUtc: new Date(Date.now() + 2000).toISOString() });
    jest.mocked(fetchMatches).mockResolvedValueOnce([soon]).mockResolvedValue([]);
    await open(<HomeScreen />);
    expect(text()).toContain('Match 7');
    await act(async () => jest.advanceTimersByTime(1500));
    expect(fetchMatches).toHaveBeenCalledTimes(1);
    await act(async () => jest.advanceTimersByTime(6000));
    expect(fetchMatches).toHaveBeenCalledTimes(2);
    expect(fetchMatches).toHaveBeenLastCalledWith('Upcoming');
    expect(text()).not.toContain('Match 7');
    await act(async () => jest.advanceTimersByTime(60000));
    expect(fetchMatches).toHaveBeenCalledTimes(2);
  } finally {
    jest.useRealTimers();
  }
});

test('Home ignores a slow answer for a tab the user has left', async () => {
  let finishUpcoming: (matches: Match[]) => void = () => {};
  jest.mocked(fetchMatches).mockImplementation((status) =>
    status === 'Upcoming'
      ? new Promise((resolve) => {
          finishUpcoming = resolve;
        })
      : Promise.resolve([match({ id: 9, title: 'Match 9', status: 'Cancelled' })]),
  );
  await open(<HomeScreen />);
  await tap('Completed');
  await act(async () => finishUpcoming([match({ id: 7, title: 'Match 7' })]));
  expect(text()).toContain('Match 9');
  expect(text()).toContain('Cancelled');
  expect(text()).not.toContain('Match 7');
});

test('Match Details says when players are not announced', async () => {
  jest.mocked(fetchMatch).mockResolvedValue(match());
  jest.mocked(fetchMatchPlayers).mockResolvedValue([]);
  await open(details);
  expect(text()).toContain('Players not announced yet');
});

test('Match Details lists players with role and credits before the start', async () => {
  jest.mocked(fetchMatch).mockResolvedValue(match());
  jest
    .mocked(fetchMatchPlayers)
    .mockResolvedValue([
      { playerId: 5, teamId: 1, name: 'Jasprit Bumrah', role: 'BOWL', credits: 10, inPlayingXi: null, points: 0 },
    ]);
  await open(details);
  expect(text()).toContain('BOWL\nJasprit Bumrah\n10.0');
  expect(text()).toContain('Starts in');
  expect(text()).not.toContain('Last updated');
});

test('Match Details can retry after a failed load', async () => {
  jest.mocked(fetchMatch).mockRejectedValueOnce(new Error('offline')).mockResolvedValue(match());
  jest.mocked(fetchMatchPlayers).mockResolvedValue([]);
  await open(details);
  expect(text()).toContain("Couldn't load this match");
  await tap('Try again');
  expect(text()).toContain('India');
});

test('Match Details leads to the predictions, also when the match was cancelled', async () => {
  jest.mocked(fetchMatchPlayers).mockResolvedValue([]);
  jest.mocked(fetchMatch).mockResolvedValue(match());
  await open(details);
  await tap('Predict');
  expect(mockNavigate).toHaveBeenLastCalledWith('Predict', { matchId: 1 });
  close();
  jest.mocked(fetchMatch).mockResolvedValue(match({ status: 'Cancelled', tossWinnerId: 2 }));
  await open(details);
  expect(text()).toContain('This match was cancelled. Teams get no points.');
  expect(text()).toContain('Toss won by Australia');
  expect(text()).not.toContain('Leaderboard');
  await tap('My predictions');
  expect(mockNavigate).toHaveBeenLastCalledWith('Predict', { matchId: 1 });
});
