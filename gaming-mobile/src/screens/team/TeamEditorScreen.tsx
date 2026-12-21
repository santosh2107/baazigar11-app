import React, { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { usePreventRemove } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { fetchMatch, fetchMatchPlayers } from '../../api/matches';
import { fetchMyTeam, saveMyTeam } from '../../api/teams';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { Loader } from '../../components/Loader';
import { ScreenContainer } from '../../components/ScreenContainer';
import { StartCountdown } from '../../components/StartCountdown';
import type { MainStackParamList } from '../../navigation/MainNavigator';
import { colors } from '../../theme/colors';
import { spacing, typography } from '../../theme/spacing';
import type { Match, MatchPlayer } from '../../types/cricket';
import { nextProblem } from '../../utils/teamRules';
import { ChooseCaptains } from './ChooseCaptains';
import { PickPlayers } from './PickPlayers';

type Props = NativeStackScreenProps<MainStackParamList, 'TeamEditor'>;

interface Selection {
  playerIds: number[];
  captainId: number | null;
  viceCaptainId: number | null;
}

const EMPTY: Selection = { playerIds: [], captainId: null, viceCaptainId: null };

/** Keeps only players still in the match. */
function keepAvailable(selection: Selection, players: MatchPlayer[]): Selection {
  const available = new Set(players.map((player) => player.playerId));
  const keep = (id: number | null) => (id !== null && available.has(id) ? id : null);
  return {
    playerIds: selection.playerIds.filter((id) => available.has(id)),
    captainId: keep(selection.captainId),
    viceCaptainId: keep(selection.viceCaptainId),
  };
}

/** Creates or edits a team in two steps: pick 11 players, then the captain and vice-captain. */
export function TeamEditorScreen({ navigation, route }: Props) {
  const { matchId } = route.params;
  const [match, setMatch] = useState<Match | null>(null);
  const [players, setPlayers] = useState<MatchPlayer[]>([]);
  const [selection, setSelection] = useState<Selection>(EMPTY);
  const [step, setStep] = useState<'players' | 'captains'>('players');
  const [changed, setChanged] = useState(false);
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  /** Reloads the match and players, keeping what the user has picked. */
  const refresh = useCallback(async () => {
    const [loadedMatch, loadedPlayers] = await Promise.all([fetchMatch(matchId), fetchMatchPlayers(matchId)]);
    setMatch(loadedMatch);
    setPlayers(loadedPlayers);
    setSelection((current) => keepAvailable(current, loadedPlayers));
    return loadedPlayers;
  }, [matchId]);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const team = await fetchMyTeam(matchId);
      const loadedPlayers = await refresh();
      if (team) setSelection(keepAvailable(team, loadedPlayers));
    } catch {
      setFailed(true);
    }
  }, [matchId, refresh]);

  useEffect(() => {
    load();
  }, [load]);

  const refreshQuietly = useCallback(() => {
    refresh().catch(() => undefined);
  }, [refresh]);

  const chosen = useMemo(
    () => players.filter((player) => selection.playerIds.includes(player.playerId)),
    [players, selection.playerIds],
  );
  const locked = match !== null && match.status !== 'Upcoming';

  useLayoutEffect(() => {
    navigation.setOptions({ title: step === 'players' ? 'Pick 11 Players' : 'Captain & Vice-captain' });
  }, [navigation, step]);

  // Back from the second step returns to the first. Leaving with unsaved picks asks first.
  usePreventRemove(!saved && !locked && (step === 'captains' || changed), ({ data }) => {
    if (step === 'captains') {
      goTo('players');
      return;
    }
    Alert.alert('Leave without saving?', 'Your changes to this team will be lost.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: () => navigation.dispatch(data.action) },
    ]);
  });

  useEffect(() => {
    if (saved) navigation.popTo('MyTeam', { matchId });
  }, [saved, navigation, matchId]);

  /** A message about one step makes no sense on the other. */
  const goTo = (next: typeof step) => {
    setStep(next);
    setMessage(null);
  };

  const change = (values: Partial<Selection>) => {
    setSelection((current) => ({ ...current, ...values }));
    setChanged(true);
    setMessage(null);
  };

  const handleToggle = ({ playerId }: MatchPlayer) => {
    if (!selection.playerIds.includes(playerId)) {
      change({ playerIds: [...selection.playerIds, playerId] });
      return;
    }
    change({
      playerIds: selection.playerIds.filter((id) => id !== playerId),
      ...(selection.captainId === playerId && { captainId: null }),
      ...(selection.viceCaptainId === playerId && { viceCaptainId: null }),
    });
  };

  const handleSave = async () => {
    const { playerIds, captainId, viceCaptainId } = selection;
    if (captainId === null || viceCaptainId === null) return;
    setSaving(true);
    setMessage(null);
    try {
      await saveMyTeam(matchId, { playerIds, captainId, viceCaptainId });
      setSaved(true);
    } catch (error: any) {
      setMessage(error?.response?.data?.message ?? "Couldn't save. Check your internet connection and try again.");
      if (error?.response) {
        // Refused: the match or its players may have changed, so show what the server has now.
        setStep('players');
        refreshQuietly();
      }
    } finally {
      setSaving(false);
    }
  };

  if (!match || failed) {
    return (
      <ScreenContainer edges={['bottom']}>
        {failed ? (
          <View style={styles.failed}>
            <EmptyState title="Couldn't load the players" description="Check your internet connection and try again." />
            <Button title="Try again" onPress={load} />
          </View>
        ) : (
          <Loader label="Loading players…" />
        )}
      </ScreenContainer>
    );
  }

  const problem = nextProblem(match, chosen);
  const captainsReady = selection.captainId !== null && selection.viceCaptainId !== null;
  const hint = step === 'players' ? problem : captainsReady ? null : 'Choose a captain and a vice-captain.';

  return (
    <ScreenContainer edges={['bottom']}>
      {step === 'players' ? (
        <PickPlayers
          match={match}
          players={players}
          chosen={chosen}
          disabled={locked}
          onToggle={handleToggle}
          onBlocked={setMessage}
        />
      ) : (
        <ChooseCaptains
          match={match}
          chosen={chosen}
          captainId={selection.captainId}
          viceCaptainId={selection.viceCaptainId}
          disabled={locked || saving}
          onChange={(captainId, viceCaptainId) => change({ captainId, viceCaptainId })}
        />
      )}

      <View style={styles.footer}>
        {locked ? (
          <Text style={styles.error}>
            {match.status === 'Cancelled' ? 'This match was cancelled.' : 'This match has started, so teams are locked.'}
          </Text>
        ) : (
          <>
            <StartCountdown startTimeUtc={match.startTimeUtc} onEnd={refreshQuietly} style={styles.countdown} />
            {(message ?? hint) && <Text style={message ? styles.error : styles.hint}>{message ?? hint}</Text>}
          </>
        )}
        {step === 'players' ? (
          <Button title="Continue" disabled={locked || problem !== null} onPress={() => goTo('captains')} />
        ) : (
          <Button title="Save team" disabled={locked || !captainsReady} loading={saving} onPress={handleSave} />
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  failed: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  footer: {
    padding: spacing.md,
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  countdown: { ...typography.caption, color: colors.textMuted, textAlign: 'center' },
  hint: { ...typography.body, color: colors.text, textAlign: 'center' },
  error: { ...typography.body, color: colors.danger, textAlign: 'center' },
});
