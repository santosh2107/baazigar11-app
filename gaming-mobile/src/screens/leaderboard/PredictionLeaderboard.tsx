import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { fetchPredictionRanking } from '../../api/predictions';
import { Card } from '../../components/Card';
import { LoadFailed } from '../../components/LoadFailed';
import { Loader } from '../../components/Loader';
import { RankingList } from '../../components/RankingList';
import { useScreenData } from '../../hooks/useScreenData';
import { colors } from '../../theme/colors';
import { spacing, typography } from '../../theme/spacing';

const EMPTY = { title: 'No ranks yet', description: 'Ranks appear when the first predicted match is finished.' };

/** One ranking for the predictions of all matches. */
export function PredictionLeaderboard() {
  const { data, failed, refreshing, refresh } = useScreenData(fetchPredictionRanking);

  if (!data) {
    return failed ? (
      <LoadFailed title="Couldn't load the leaderboard" onRetry={refresh} retrying={refreshing} />
    ) : (
      <Loader label="Loading leaderboard…" />
    );
  }

  const { joined, rows } = data;

  return (
    <RankingList
      ranking={data}
      header={
        <>
          {failed && <Text style={styles.error}>Couldn't update the leaderboard. Pull down to retry.</Text>}
          <Card>
            <Text style={styles.title}>All matches together</Text>
            <Text style={styles.detail}>Each correct prediction gives 10 points.</Text>
            {joined > 0 && <Text style={styles.detail}>{`${joined} ${joined === 1 ? 'user' : 'users'} ranked`}</Text>}
            {rows.length > 0 && !rows.some((row) => row.isMe) && (
              <Text style={styles.detail}>You get a rank when a match you predicted is finished.</Text>
            )}
          </Card>
        </>
      }
      empty={EMPTY}
      refreshing={refreshing}
      onRefresh={refresh}
    />
  );
}

const styles = StyleSheet.create({
  error: { ...typography.caption, color: colors.danger, marginBottom: spacing.sm },
  title: { ...typography.h3, color: colors.text },
  detail: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs },
});
