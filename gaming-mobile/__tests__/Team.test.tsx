import React from 'react';
import { Alert, Text, TouchableOpacity } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { fetchMatch, fetchMatchPlayers } from '../src/api/matches';
import { fetchMyTeam, saveMyTeam } from '../src/api/teams';
import { TeamEditorScreen } from '../src/screens/team/TeamEditorScreen';
import type { Match, MatchPlayer } from '../src/types/cricket';
import { nextProblem, ROLES, whyNotAdd } from '../src/utils/teamRules';

let mockPrevent = { active: false, callback: (_: any) => {} };
jest.mock('../src/api/matches');
jest.mock('../src/api/teams');
jest.mock('@react-navigation/native', () => ({
  usePreventRemove: (active: boolean, callback: (_: any) => void) => {
    mockPrevent = { active, callback };
  },
}));

const match: Match = {
  id: 1,
  title: 'India vs Australia',
  format: 'T20',
  teamA: { id: 1, name: 'India', shortName: 'IND' },
  teamB: { id: 2, name: 'Australia', shortName: 'AUS' },
  startTimeUtc: new Date(Date.now() + 5 * 3600 * 1000).toISOString(),
  status: 'Upcoming',
  scoreSummary: null,
  venue: 'Mumbai',
  tossWinnerId: null,
  noToss: false,
  winnerId: null,
  noWinner: false,
  isFinal: false,
  updatedAtUtc: '',
  squadsReady: true,
};

// Ids 1-12 are India and 21-32 are Australia, with the four roles repeating. All cost 9.
const player = (id: number, values: Partial<MatchPlayer> = {}): MatchPlayer => ({
  playerId: id,
  teamId: id < 20 ? 1 : 2,
  name: `P${id}`,
  role: ROLES[((id % 20) - 1) % 4],
  credits: 9,
  inPlayingXi: null,
  points: 0,
  ...values,
});
const range = (from: number, count: number) => Array.from({ length: count }, (_, i) => from + i);
const squad = [...range(1, 12), ...range(21, 12)].map((id) => player(id));
const pick = (fromA: number, fromB: number) => [...squad.slice(0, fromA), ...squad.slice(12, 12 + fromB)];
const eleven = pick(6, 5);

describe('team rules', () => {
  test('a valid 11 has nothing to fix, including exactly 100 credits and 7 from one team', () => {
    expect(nextProblem(match, eleven)).toBeNull();
    expect(nextProblem(match, pick(7, 4))).toBeNull();
    expect(nextProblem(match, [{ ...eleven[0], credits: 10 }, ...eleven.slice(1)])).toBeNull();
  });

  test('says what to fix next', () => {
    expect(nextProblem(match, [])).toBe('Choose 11 more players.');
    expect(nextProblem(match, pick(5, 5))).toBe('Choose 1 more player.');
    expect(nextProblem(match, pick(8, 3))).toContain('up to 7 players from India');
    expect(nextProblem(match, [{ ...eleven[0], credits: 12 }, ...eleven.slice(1)])).toContain('2.0 credits over');
    const noKeeper = eleven.map((p) => (p.role === 'WK' ? { ...p, role: 'BAT' as const } : p));
    expect(nextProblem(match, noKeeper)).toBe('Choose at least 1 wicket-keeper.');
    expect(nextProblem(match, noKeeper.slice(0, 10))).toBe('Choose at least 1 wicket-keeper.');
  });

  test('explains why a player cannot be added', () => {
    expect(whyNotAdd(squad[11], eleven)).toContain('already have 11');
    expect(whyNotAdd(squad[8], pick(7, 0))).toContain('up to 7');
    expect(whyNotAdd(player(12, { credits: 10.5 }), pick(5, 5))).toContain('10.0 left');
    expect(whyNotAdd(player(12, { credits: 10 }), pick(5, 5))).toBeNull();
  });
});

describe('team editor', () => {
  const navigation = { setOptions: jest.fn(), popTo: jest.fn(), dispatch: jest.fn() };
  const savedTeam = {
    playerIds: eleven.map((p) => p.playerId),
    captainId: 1,
    viceCaptainId: 2,
    totalPoints: 0,
    updatedAtUtc: '',
  };
  let screen: ReactTestRenderer.ReactTestRenderer;

  const open = () =>
    act(async () => {
      screen = ReactTestRenderer.create(
        <TeamEditorScreen navigation={navigation as any} route={{ params: { matchId: 1 } } as any} />,
      );
    });
  const text = () =>
    screen.root
      .findAllByType(Text)
      .map((node) => [node.props.children].flat().join(''))
      .join('\n');
  const button = (label: string) =>
    screen.root
      .findAllByType(TouchableOpacity)
      .find(
        (node) =>
          node.props.accessibilityLabel?.startsWith(label) ||
          node.findAllByType(Text).some((t) => t.props.children === label),
      )!;
  const tap = (label: string) => act(async () => button(label).props.onPress());

  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(fetchMatch).mockResolvedValue(match);
    jest.mocked(fetchMatchPlayers).mockResolvedValue(squad);
    jest.mocked(fetchMyTeam).mockResolvedValue(savedTeam);
  });
  afterEach(() => act(() => screen.unmount()));

  test('a new team is picked, gets captains and is saved', async () => {
    jest.mocked(fetchMyTeam).mockResolvedValue(null);
    jest.mocked(saveMyTeam).mockResolvedValue(savedTeam);
    await open();
    expect(button('Continue').props.disabled).toBe(true);
    for (const role of ROLES) {
      await tap(`${role} (0)`);
      for (const p of eleven.filter((e) => e.role === role)) await tap(`${p.name},`);
    }
    await tap('P12,');
    expect(text()).toContain('You already have 11 players');
    await tap('Continue');
    expect(text()).not.toContain('You already have 11 players');
    expect(button('Save team').props.disabled).toBe(true);
    await tap('Captain: P1');
    await tap('Vice-captain: P1'); // moves the badge, so there is no captain now
    expect(button('Save team').props.disabled).toBe(true);
    await tap('Captain: P5');
    await tap('Save team');
    expect(saveMyTeam).toHaveBeenCalledWith(1, { playerIds: expect.any(Array), captainId: 5, viceCaptainId: 1 });
    expect(jest.mocked(saveMyTeam).mock.calls[0][1].playerIds.sort((a, b) => a - b)).toEqual(savedTeam.playerIds);
    expect(navigation.popTo).toHaveBeenCalledWith('MyTeam', { matchId: 1 });
    expect(mockPrevent.active).toBe(false);
  });

  test('removing the captain clears the captain, and back asks before losing changes', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await open();
    expect(mockPrevent.active).toBe(false);
    await tap('P1,');
    await tap('P9,');
    expect(mockPrevent.active).toBe(true);
    act(() => mockPrevent.callback({ data: { action: 'back' } }));
    expect(alert).toHaveBeenCalled();
    await tap('Continue');
    expect(button('Save team').props.disabled).toBe(true);
    act(() => mockPrevent.callback({ data: { action: 'back' } }));
    expect(alert).toHaveBeenCalledTimes(1);
    expect(text()).toContain('Continue');
  });

  test('no internet while saving keeps the picks for another try', async () => {
    jest.mocked(saveMyTeam).mockRejectedValueOnce(new Error('Network Error')).mockResolvedValue(savedTeam);
    await open();
    await tap('Continue');
    await tap('Save team');
    expect(text()).toContain("Couldn't save");
    await tap('Save team');
    expect(navigation.popTo).toHaveBeenCalled();
  });

  test('a player removed by the admin is named, and the list reloads', async () => {
    const refusal = 'Not in this match any more: P1. Choose someone else.';
    jest.mocked(saveMyTeam).mockRejectedValue({ response: { data: { message: refusal } } });
    await open();
    await tap('Continue');
    jest.mocked(fetchMatchPlayers).mockResolvedValue(squad.slice(1));
    await tap('Save team');
    expect(text()).toContain(refusal);
    expect(text()).toContain('10/11');
    expect(button('Continue').props.disabled).toBe(true);
  });

  test('a match that starts while picking locks the screen', async () => {
    jest.mocked(saveMyTeam).mockRejectedValue({ response: { data: { message: 'locked' } } });
    await open();
    await tap('Continue');
    jest.mocked(fetchMatch).mockResolvedValue({ ...match, status: 'Live' });
    await tap('Save team');
    expect(text()).toContain('This match has started, so teams are locked.');
    expect(button('Continue').props.disabled).toBe(true);
    expect(button('P1,').props.disabled).toBe(true);
    expect(mockPrevent.active).toBe(false);
  });
});
