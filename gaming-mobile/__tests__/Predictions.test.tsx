import React from 'react';
import { AppState } from 'react-native';
import { act } from 'react-test-renderer';
import { button, close, match, open, tap, text } from '../jest/screen';
import { fetchMyGames } from '../src/api/games';
import { fetchPredictionRanking, fetchPredictions, savePrediction } from '../src/api/predictions';
import { LeaderboardScreen } from '../src/screens/leaderboard/LeaderboardScreen';
import { MyGamesScreen } from '../src/screens/MyGamesScreen';
import { PredictScreen } from '../src/screens/PredictScreen';
import type { Answer, AnswerStatus, Predictions, Question } from '../src/types/cricket';

const mockNavigate = jest.fn();
jest.mock('../src/api/games');
jest.mock('../src/api/predictions');
jest.mock('../src/api/matches', () => ({ fetchMatches: jest.fn(async () => []) }));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
  useFocusEffect: (effect: () => void) => require('react').useEffect(effect, [effect]),
}));

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const INDIA = 1;
const AUSTRALIA = 2;
const inTime = (ms: number) => new Date(Date.now() + ms).toISOString();
const answer = (teamId: number, status: AnswerStatus = 'Pending'): Answer => ({
  teamId,
  status,
  points: status === 'Correct' ? 10 : 0,
});
const question = (values: Partial<Question> = {}): Question => ({
  isOpen: true,
  locksAtUtc: inTime(5 * HOUR),
  answer: null,
  ...values,
});
const predictions = (winner: Partial<Question> = {}, toss: Partial<Question> = {}): Predictions => ({
  match: match(),
  winner: question(winner),
  toss: question({ locksAtUtc: inTime(4 * HOUR), ...toss }),
});

const predict = <PredictScreen {...({ route: { params: { matchId: 1 } } } as any)} />;
const isChosen = (label: string) => button(label).props.accessibilityState.checked;
const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));
let returnToApp: () => void;

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  AppState.currentState = 'active';
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_, listener) => {
    returnToApp = () => (listener as (state: string) => void)('active');
    return { remove: jest.fn() } as any;
  });
});
afterEach(() => {
  close();
  jest.useRealTimers();
});

describe('Predict', () => {
  test('tapping a team saves the answer to that question', async () => {
    jest.mocked(fetchPredictions).mockResolvedValue(predictions({}, { answer: answer(INDIA) }));
    jest
      .mocked(savePrediction)
      .mockResolvedValue(predictions({ answer: answer(AUSTRALIA) }, { answer: answer(INDIA) }));
    await open(predict);
    expect(text()).toContain('Who will win the match?\nCloses in 5h 0m');
    expect(text()).toContain('Who will win the toss?\nCloses in 4h 0m');
    expect(text()).toContain('A correct answer gives 10 points.');

    await tap('Who will win the match? Australia');
    expect(savePrediction).toHaveBeenCalledWith(1, 'winner', AUSTRALIA);
    expect(isChosen('Who will win the match? Australia')).toBe(true);
    expect(isChosen('Who will win the match? India')).toBe(false);
    expect(isChosen('Who will win the toss? India')).toBe(true);
    expect(text()).toContain('Saved. You can change it until the question closes.');

    await tap('Who will win the match? Australia');
    expect(savePrediction).toHaveBeenCalledTimes(1);
  });

  test('shows the tapped team at once, and nothing else can be tapped while it saves', async () => {
    jest.mocked(fetchPredictions).mockResolvedValue(predictions());
    jest.mocked(savePrediction).mockReturnValue(new Promise(() => {}));
    await open(predict);
    await tap('Who will win the toss? India');
    expect(savePrediction).toHaveBeenCalledWith(1, 'toss', INDIA);
    expect(isChosen('Who will win the toss? India')).toBe(true);
    expect(text().match(/Saving…/g)).toHaveLength(1);
    expect(button('Who will win the match? Australia').props.disabled).toBe(true);
  });

  test('a slow update from before the save does not bring the old answer back', async () => {
    let finishUpdate: (old: Predictions) => void = () => {};
    jest.mocked(fetchPredictions).mockResolvedValueOnce(predictions());
    jest.mocked(fetchPredictions).mockReturnValueOnce(new Promise((resolve) => (finishUpdate = resolve)));
    jest.mocked(savePrediction).mockResolvedValue(predictions({ answer: answer(INDIA) }));
    await open(predict);
    await act(async () => returnToApp());
    await tap('Who will win the match? India');
    await act(async () => finishUpdate(predictions()));
    expect(isChosen('Who will win the match? India')).toBe(true);
  });

  test('says why an answer was refused, and shows that the question has closed', async () => {
    jest.mocked(fetchPredictions).mockResolvedValueOnce(predictions());
    jest.mocked(fetchPredictions).mockResolvedValueOnce(predictions({}, { isOpen: false }));
    jest.mocked(savePrediction).mockRejectedValue({ response: { data: { message: 'The toss question is closed.' } } });
    await open(predict);
    await tap('Who will win the toss? India');
    expect(text()).toContain('Who will win the toss?\nClosed\nIndia\nAustralia\nThe toss question is closed.');
    expect(isChosen('Who will win the toss? India')).toBe(false);
    expect(button('Who will win the match? India').props.disabled).toBe(false);
  });

  test('keeps the saved answer when there is no internet', async () => {
    jest.mocked(fetchPredictions).mockResolvedValue(predictions({ answer: answer(INDIA) }));
    jest.mocked(savePrediction).mockRejectedValue(new Error('Network Error'));
    await open(predict);
    await tap('Who will win the match? Australia');
    expect(text()).toContain("Couldn't save. Check your internet connection and try again.");
    expect(isChosen('Who will win the match? India')).toBe(true);
    expect(fetchPredictions).toHaveBeenCalledTimes(1);
  });

  test.each<[string, Answer | null]>([
    ["Closed\nIndia\nAustralia\nYou didn't answer this question.", null],
    ['Waiting for result\nIndia\nAustralia', answer(INDIA)],
    ['Correct +10\nIndia\nAustralia', answer(INDIA, 'Correct')],
    ['Wrong\nIndia\nAustralia', answer(INDIA, 'Wrong')],
    ["Doesn't count\nIndia\nAustralia", answer(INDIA, 'Void')],
  ])('a closed question can only be read: %j', async (shown, given) => {
    const closed = { isOpen: false, answer: given };
    const live = match({ status: 'Live', tossWinnerId: AUSTRALIA });
    jest.mocked(fetchPredictions).mockResolvedValue({ ...predictions(closed, closed), match: live });
    await open(predict);
    expect(text()).toContain(`Who will win the match?\n${shown}`);
    expect(text()).toContain('Toss won by Australia');
    expect(text()).not.toContain('Closes in');
    expect(button('Who will win the match? India').props.disabled).toBe(true);
    expect(button('Who will win the toss? Australia').props.disabled).toBe(true);
  });

  test('asks the server again when the time is over', async () => {
    jest.mocked(fetchPredictions).mockResolvedValueOnce(predictions({}, { locksAtUtc: inTime(2000) }));
    jest.mocked(fetchPredictions).mockResolvedValueOnce(predictions({}, { isOpen: false }));
    await open(predict);
    expect(text()).toContain('Closes in 2s');
    await wait(2000);
    expect(fetchPredictions).toHaveBeenCalledTimes(2);
    expect(text()).toContain('Who will win the toss?\nClosed');
  });
});

describe('My Games', () => {
  const none = { team: null, winner: null, toss: null };

  test('lists teams, predictions, points and ranks, and opens a match', async () => {
    jest.mocked(fetchMyGames).mockResolvedValue([
      { ...none, match: match({ id: 1, title: 'Live one', status: 'Live' }), team: { points: 364.5, rank: 2 } },
      {
        ...none,
        match: match({ id: 2, title: 'Next one' }),
        team: { points: null, rank: null },
        winner: answer(INDIA),
      },
      {
        match: match({ id: 3, title: 'Rained off', status: 'Cancelled' }),
        team: { points: null, rank: null },
        winner: answer(INDIA, 'Void'),
        toss: answer(AUSTRALIA, 'Correct'),
      },
    ]);
    await open(<MyGamesScreen />);
    expect(text()).toMatch(/Live one\n● LIVE\n.+\nMy team\n364.5 points · Rank 2\nPoints are not final/);
    expect(text()).toMatch(
      /Next one\nUpcoming\nStarts in 2d 2h\n.+\nMy team\nSaved\nMatch winner: IND\nWaiting for result/,
    );
    expect(text()).toMatch(
      /Rained off\nCancelled\n.+\nMy team\nNo points\nMatch winner: IND\nDoesn't count\nToss winner: AUS\nCorrect \+10$/,
    );
    await tap('Next one');
    expect(mockNavigate).toHaveBeenCalledWith('MatchDetails', { matchId: 2 });
  });

  test('updates every minute while a match is live', async () => {
    jest.mocked(fetchMyGames).mockResolvedValue([{ ...none, match: match({ status: 'Live' }), winner: answer(INDIA) }]);
    await open(<MyGamesScreen />);
    await wait(MINUTE);
    expect(fetchMyGames).toHaveBeenCalledTimes(2);
    jest.mocked(fetchMyGames).mockResolvedValue([{ ...none, match: match(), winner: answer(INDIA) }]);
    await wait(MINUTE);
    await wait(5 * MINUTE);
    expect(fetchMyGames).toHaveBeenCalledTimes(3);
  });

  test('offers a retry when offline, and explains an empty list', async () => {
    jest.mocked(fetchMyGames).mockRejectedValueOnce(new Error('offline')).mockResolvedValue([]);
    await open(<MyGamesScreen />);
    expect(text()).toContain("Couldn't load your games");
    await tap('Try again');
    expect(text()).toContain('No games yet');
  });
});

describe('prediction leaderboard', () => {
  test('is one ranking for all matches, next to the fantasy ranks', async () => {
    jest.mocked(fetchPredictionRanking).mockResolvedValue({
      joined: 130,
      rows: [
        { rank: 1, name: 'Asha', points: 40, isMe: false },
        { rank: 118, name: 'Ravi', points: 10, isMe: true },
      ],
    });
    await open(<LeaderboardScreen />);
    expect(fetchPredictionRanking).not.toHaveBeenCalled();
    await tap('Predictions');
    expect(text()).toContain('130 users ranked');
    expect(text()).toContain('1\nAsha\n40\n118\nRavi (you)\n10');
    expect(text()).not.toContain('You get a rank when');
    await tap('Fantasy');
    expect(text()).toContain('No leaderboards yet');
  });

  test('tells a user without a rank how to get one', async () => {
    const rows = [{ rank: 1, name: 'Asha', points: 0, isMe: false }];
    jest.mocked(fetchPredictionRanking).mockResolvedValueOnce({ joined: 1, rows });
    await open(<LeaderboardScreen />);
    await tap('Predictions');
    expect(text()).toContain('1 user ranked\nYou get a rank when a match you predicted is finished.');
    jest.mocked(fetchPredictionRanking).mockResolvedValue({ joined: 0, rows: [] });
    await act(async () => returnToApp());
    expect(text()).toContain('No ranks yet');
  });
});
