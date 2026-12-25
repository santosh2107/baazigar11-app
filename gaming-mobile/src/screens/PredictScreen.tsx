import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { fetchPredictions, savePrediction, type QuestionName } from '../api/predictions';
import { AnswerBadge } from '../components/AnswerBadge';
import { Badge } from '../components/Badge';
import { Card } from '../components/Card';
import { Countdown } from '../components/Countdown';
import { LoadFailed } from '../components/LoadFailed';
import { Loader } from '../components/Loader';
import { MatchHeader } from '../components/MatchHeader';
import { MatchResult } from '../components/MatchResult';
import { ScreenContainer } from '../components/ScreenContainer';
import { useMatchData } from '../hooks/useMatchData';
import type { MainStackParamList } from '../navigation/MainNavigator';
import { colors } from '../theme/colors';
import { radii, spacing, typography } from '../theme/spacing';
import type { Match, Question } from '../types/cricket';
import { saveProblem } from '../utils/errors';
import { formatDateTime } from '../utils/points';

type Props = NativeStackScreenProps<MainStackParamList, 'Predict'>;

const QUESTIONS: { name: QuestionName; title: string }[] = [
  { name: 'winner', title: 'Who will win the match?' },
  { name: 'toss', title: 'Who will win the toss?' },
];

/** The two questions of a match. Tapping a team saves it as the answer. */
export function PredictScreen({ route }: Props) {
  const { matchId } = route.params;
  const { data, failed, refreshing, show, load, refresh } = useMatchData(
    useCallback(() => fetchPredictions(matchId), [matchId]),
  );
  const [saving, setSaving] = useState<{ name: QuestionName; teamId: number } | null>(null);
  const [problem, setProblem] = useState<{ name: QuestionName; message: string } | null>(null);

  if (!data) {
    return (
      <ScreenContainer edges={['bottom']}>
        {failed ? (
          <LoadFailed title="Couldn't load the questions" onRetry={refresh} retrying={refreshing} />
        ) : (
          <Loader label="Loading questions…" />
        )}
      </ScreenContainer>
    );
  }

  const choose = async (name: QuestionName, teamId: number) => {
    if (teamId === data[name].answer?.teamId) return;
    setSaving({ name, teamId });
    setProblem(null);
    try {
      show(await savePrediction(matchId, name, teamId));
    } catch (error: any) {
      setProblem({ name, message: saveProblem(error) });
      // Refused: the question may have closed, so show what the server has now.
      if (error?.response) load();
    } finally {
      setSaving(null);
    }
  };

  const { match } = data;

  return (
    <ScreenContainer edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} />}>
        {failed && <Text style={styles.error}>Couldn't update your predictions. Pull down to retry.</Text>}
        <Card>
          <MatchHeader match={match} />
          <Text style={styles.detail}>🗓 {formatDateTime(match.startTimeUtc)}</Text>
          <MatchResult match={match} style={styles.detail} />
        </Card>
        {QUESTIONS.map(({ name, title }) => (
          <QuestionCard
            key={name}
            title={title}
            match={match}
            question={data[name]}
            savingTeamId={saving?.name === name ? saving.teamId : null}
            problem={problem?.name === name ? problem.message : null}
            disabled={saving !== null || !data[name].isOpen}
            onChoose={(teamId) => choose(name, teamId)}
            onClose={load}
          />
        ))}
      </ScrollView>
    </ScreenContainer>
  );
}

interface QuestionCardProps {
  title: string;
  match: Match;
  question: Question;
  savingTeamId: number | null;
  problem: string | null;
  disabled: boolean;
  onChoose: (teamId: number) => void;
  /** Called when the time to answer is over. */
  onClose: () => void;
}

function QuestionCard(props: QuestionCardProps) {
  const { title, match, question, savingTeamId, problem, disabled, onChoose, onClose } = props;
  const { isOpen, locksAtUtc, answer } = question;
  const chosenId = savingTeamId ?? answer?.teamId;
  const hint = savingTeamId !== null ? 'Saving…' : hintFor(question);

  return (
    <Card style={styles.question}>
      <Text style={styles.title}>{title}</Text>
      {isOpen ? (
        <Countdown to={locksAtUtc} label="Closes in" endLabel="Closing now" onEnd={onClose} style={styles.countdown} />
      ) : answer ? (
        <AnswerBadge answer={answer} />
      ) : (
        <Badge>Closed</Badge>
      )}
      <View style={styles.options} accessibilityRole="radiogroup">
        {[match.teamA, match.teamB].map((team) => {
          const isChosen = team.id === chosenId;
          return (
            <TouchableOpacity
              key={team.id}
              accessibilityRole="radio"
              accessibilityLabel={`${title} ${team.name}`}
              accessibilityState={{ checked: isChosen, disabled }}
              disabled={disabled}
              style={[styles.option, isChosen && styles.chosen, isChosen && answer?.status === 'Wrong' && styles.wrong]}
              onPress={() => onChoose(team.id)}>
              <Text style={[styles.optionText, isChosen && styles.chosenText]}>{team.name}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {problem ? <Text style={styles.error}>{problem}</Text> : hint && <Text style={styles.detail}>{hint}</Text>}
    </Card>
  );
}

function hintFor({ isOpen, answer }: Question) {
  if (!answer) return isOpen ? 'Tap a team. A correct answer gives 10 points.' : "You didn't answer this question.";
  return isOpen ? 'Saved. You can change it until the question closes.' : null;
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: spacing.xl },
  error: { ...typography.caption, color: colors.danger, marginBottom: spacing.sm },
  detail: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs },
  question: { marginTop: spacing.md, gap: spacing.sm },
  title: { ...typography.h3, color: colors.text },
  countdown: { ...typography.bodyBold, color: colors.accent },
  options: { flexDirection: 'row', gap: spacing.sm },
  option: {
    flex: 1,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chosen: { backgroundColor: colors.primary, borderColor: colors.primary },
  wrong: { backgroundColor: colors.danger, borderColor: colors.danger },
  optionText: { ...typography.bodyBold, color: colors.text, textAlign: 'center' },
  chosenText: { color: colors.textInverse },
});
