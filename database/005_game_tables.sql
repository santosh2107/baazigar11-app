-- Game tables: teams, players, matches, fantasy teams and predictions.
-- Rules that must never be broken are constraints here, so no code path can bypass them.

CREATE TABLE IF NOT EXISTS teams (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name            VARCHAR(100) NOT NULL,
    short_name      VARCHAR(10) NOT NULL,
    api_id          VARCHAR(50) NULL UNIQUE
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_teams_name ON teams (lower(name));

CREATE TABLE IF NOT EXISTS players (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name            VARCHAR(100) NOT NULL,
    team_id         BIGINT NOT NULL REFERENCES teams(id),
    role            VARCHAR(4) NOT NULL CHECK (role IN ('WK', 'BAT', 'AR', 'BOWL')),
    api_id          VARCHAR(50) NULL UNIQUE
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_players_team_name ON players (team_id, lower(name));

CREATE TABLE IF NOT EXISTS matches (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    team_a_id       BIGINT NOT NULL REFERENCES teams(id),
    team_b_id       BIGINT NOT NULL REFERENCES teams(id),
    format          VARCHAR(20) NOT NULL,
    venue           VARCHAR(150) NOT NULL,
    start_time      TIMESTAMPTZ NOT NULL,
    -- An 'upcoming' match counts as live once start_time passes; see fn_match_status.
    status          VARCHAR(10) NOT NULL DEFAULT 'upcoming'
                    CHECK (status IN ('upcoming', 'live', 'completed', 'cancelled')),
    score_text      VARCHAR(150) NULL,
    toss_winner_id  BIGINT NULL,
    winner_id       BIGINT NULL,
    no_toss         BOOLEAN NOT NULL DEFAULT FALSE, -- admin confirmed there was none; NULL winner alone = not entered
    no_winner       BOOLEAN NOT NULL DEFAULT FALSE,
    toss_closed     BOOLEAN NOT NULL DEFAULT FALSE, -- keeps the toss question closed when the start is delayed after it closed
    is_final        BOOLEAN NOT NULL DEFAULT FALSE,
    auto_sync       BOOLEAN NOT NULL DEFAULT TRUE, -- off = the cricket API must not overwrite this match
    api_id          VARCHAR(50) NULL UNIQUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_matches_two_teams CHECK (team_a_id <> team_b_id),
    CONSTRAINT ck_matches_toss_winner CHECK (toss_winner_id IN (team_a_id, team_b_id)),
    CONSTRAINT ck_matches_winner CHECK (winner_id IN (team_a_id, team_b_id)),
    CONSTRAINT ck_matches_no_toss CHECK (NOT no_toss OR toss_winner_id IS NULL),
    CONSTRAINT ck_matches_no_winner CHECK (NOT no_winner OR winner_id IS NULL)
);
-- The same two teams can't start two matches at the same moment, whichever is listed first.
CREATE UNIQUE INDEX IF NOT EXISTS uq_matches_teams_start
    ON matches (LEAST(team_a_id, team_b_id), GREATEST(team_a_id, team_b_id), start_time)
    WHERE status <> 'cancelled';
CREATE INDEX IF NOT EXISTS idx_matches_start ON matches (start_time);

CREATE TABLE IF NOT EXISTS match_players (
    match_id        BIGINT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    player_id       BIGINT NOT NULL REFERENCES players(id),
    team_id         BIGINT NOT NULL REFERENCES teams(id), -- side played for in this match
    role            VARCHAR(4) NOT NULL CHECK (role IN ('WK', 'BAT', 'AR', 'BOWL')),
    credits         NUMERIC(4,1) NOT NULL DEFAULT 8
                    CHECK (credits BETWEEN 4 AND 12 AND credits * 2 = floor(credits * 2)),
    in_playing_xi   BOOLEAN NULL, -- NULL = not announced yet
    runs            INT NOT NULL DEFAULT 0 CHECK (runs >= 0),
    fours           INT NOT NULL DEFAULT 0 CHECK (fours >= 0),
    sixes           INT NOT NULL DEFAULT 0 CHECK (sixes >= 0),
    is_out          BOOLEAN NOT NULL DEFAULT FALSE,
    wickets         INT NOT NULL DEFAULT 0 CHECK (wickets >= 0),
    catches         INT NOT NULL DEFAULT 0 CHECK (catches >= 0),
    stumpings       INT NOT NULL DEFAULT 0 CHECK (stumpings >= 0),
    run_outs        INT NOT NULL DEFAULT 0 CHECK (run_outs >= 0),
    points          NUMERIC(7,1) NOT NULL DEFAULT 0,
    PRIMARY KEY (match_id, player_id),
    CONSTRAINT ck_match_players_boundaries CHECK (fours * 4 + sixes * 6 <= runs)
);
CREATE INDEX IF NOT EXISTS idx_match_players_player ON match_players (player_id);

CREATE TABLE IF NOT EXISTS user_teams (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id         BIGINT NOT NULL REFERENCES users(id),
    match_id        BIGINT NOT NULL REFERENCES matches(id),
    captain_id      BIGINT NOT NULL REFERENCES players(id),
    vice_captain_id BIGINT NOT NULL REFERENCES players(id),
    total_points    NUMERIC(8,1) NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_user_teams_one_per_match UNIQUE (user_id, match_id),
    CONSTRAINT ck_user_teams_captains CHECK (captain_id <> vice_captain_id)
);
CREATE INDEX IF NOT EXISTS idx_user_teams_match ON user_teams (match_id, total_points DESC);

CREATE TABLE IF NOT EXISTS user_team_players (
    user_team_id    BIGINT NOT NULL REFERENCES user_teams(id) ON DELETE CASCADE,
    player_id       BIGINT NOT NULL REFERENCES players(id),
    PRIMARY KEY (user_team_id, player_id)
);
CREATE INDEX IF NOT EXISTS idx_user_team_players_player ON user_team_players (player_id);

CREATE TABLE IF NOT EXISTS predictions (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id         BIGINT NOT NULL REFERENCES users(id),
    match_id        BIGINT NOT NULL REFERENCES matches(id),
    question        VARCHAR(10) NOT NULL CHECK (question IN ('winner', 'toss')),
    answer_team_id  BIGINT NOT NULL REFERENCES teams(id),
    status          VARCHAR(10) NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'correct', 'wrong', 'void')),
    points          INT NOT NULL DEFAULT 0,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_predictions_one_answer UNIQUE (user_id, match_id, question)
);
CREATE INDEX IF NOT EXISTS idx_predictions_match ON predictions (match_id);

CREATE TABLE IF NOT EXISTS sync_logs (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    run_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    type            VARCHAR(20) NOT NULL,
    success         BOOLEAN NOT NULL,
    message         TEXT NULL
);
CREATE INDEX IF NOT EXISTS idx_sync_logs_run_at ON sync_logs (run_at DESC);
