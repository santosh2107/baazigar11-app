-- Sample matches for local testing. Not run automatically: this folder is skipped when the
-- database is created, so sample data never reaches a live server. Run it by hand:
--   docker exec -i baazigar11-postgres psql -U postgres -d baazigar11_dev < database/sample/sample_matches.sql

DO $$
DECLARE
    v_match BIGINT;
    v_a     BIGINT;
    v_b     BIGINT;
BEGIN
    -- 1. Upcoming, with full squads.
    v_match := sp_create_match('India', 'IND', 'Australia', 'AUS', 'T20', 'Wankhede Stadium, Mumbai',
                               date_trunc('hour', now()) + INTERVAL '26 hours', FALSE);
    SELECT team_a_id, team_b_id INTO v_a, v_b FROM matches WHERE id = v_match;
    PERFORM sp_save_match_players(v_match, (
        SELECT jsonb_agg(jsonb_build_object('teamId', CASE side WHEN 'A' THEN v_a ELSE v_b END,
                                            'name', name, 'role', role, 'credits', credits))
        FROM (VALUES
            ('A', 'Sanju Samson', 'WK', 9.0), ('A', 'Rishabh Pant', 'WK', 8.5),
            ('A', 'Suryakumar Yadav', 'BAT', 10.0), ('A', 'Abhishek Sharma', 'BAT', 10.0),
            ('A', 'Shubman Gill', 'BAT', 9.5), ('A', 'Tilak Varma', 'BAT', 9.0), ('A', 'Rinku Singh', 'BAT', 8.0),
            ('A', 'Hardik Pandya', 'AR', 10.0), ('A', 'Axar Patel', 'AR', 9.0), ('A', 'Shivam Dube', 'AR', 8.0),
            ('A', 'Washington Sundar', 'AR', 7.5), ('A', 'Jasprit Bumrah', 'BOWL', 10.0),
            ('A', 'Varun Chakaravarthy', 'BOWL', 9.0), ('A', 'Arshdeep Singh', 'BOWL', 9.0), ('A', 'Kuldeep Yadav', 'BOWL', 8.5),
            ('B', 'Josh Inglis', 'WK', 9.0), ('B', 'Alex Carey', 'WK', 7.5),
            ('B', 'Travis Head', 'BAT', 10.0), ('B', 'Tim David', 'BAT', 9.0), ('B', 'Matthew Short', 'BAT', 8.0),
            ('B', 'Glenn Maxwell', 'AR', 9.5), ('B', 'Mitchell Marsh', 'AR', 9.5), ('B', 'Cameron Green', 'AR', 9.0),
            ('B', 'Marcus Stoinis', 'AR', 8.5), ('B', 'Pat Cummins', 'BOWL', 9.0), ('B', 'Adam Zampa', 'BOWL', 9.0),
            ('B', 'Josh Hazlewood', 'BOWL', 9.0), ('B', 'Nathan Ellis', 'BOWL', 8.0),
            ('B', 'Ben Dwarshuis', 'BOWL', 7.5), ('B', 'Sean Abbott', 'BOWL', 7.5)
        ) AS s(side, name, role, credits)));

    -- 2. Upcoming, players not announced yet.
    PERFORM sp_create_match('England', 'ENG', 'South Africa', 'RSA', 'ODI', 'Lord''s, London',
                            date_trunc('hour', now()) + INTERVAL '3 days', FALSE);

    -- 3. Live now.
    v_match := sp_create_match('New Zealand', 'NZ', 'Pakistan', 'PAK', 'T20', 'Eden Park, Auckland',
                               date_trunc('minute', now()) - INTERVAL '45 minutes', TRUE);
    UPDATE matches SET score_text = 'NZ 96/2 (10.4 ov)' WHERE id = v_match;
    SELECT team_a_id, team_b_id INTO v_a, v_b FROM matches WHERE id = v_match;
    PERFORM sp_save_match_players(v_match, (
        SELECT jsonb_agg(jsonb_build_object('teamId', CASE side WHEN 'A' THEN v_a ELSE v_b END,
                                            'name', name, 'role', role, 'credits', credits))
        FROM (VALUES
            ('A', 'Devon Conway', 'WK', 9.0), ('A', 'Finn Allen', 'BAT', 9.0), ('A', 'Kane Williamson', 'BAT', 9.5),
            ('A', 'Mark Chapman', 'BAT', 8.0), ('A', 'Daryl Mitchell', 'AR', 9.0), ('A', 'Glenn Phillips', 'AR', 9.0),
            ('A', 'Mitchell Santner', 'AR', 8.5), ('A', 'Michael Bracewell', 'AR', 8.0), ('A', 'Matt Henry', 'BOWL', 9.0),
            ('A', 'Lockie Ferguson', 'BOWL', 8.5), ('A', 'Ish Sodhi', 'BOWL', 8.0),
            ('B', 'Mohammad Rizwan', 'WK', 9.0), ('B', 'Babar Azam', 'BAT', 9.5), ('B', 'Fakhar Zaman', 'BAT', 9.0),
            ('B', 'Saim Ayub', 'AR', 9.0), ('B', 'Salman Agha', 'AR', 8.5), ('B', 'Shadab Khan', 'AR', 8.5),
            ('B', 'Iftikhar Ahmed', 'AR', 8.0), ('B', 'Faheem Ashraf', 'AR', 7.5), ('B', 'Shaheen Afridi', 'BOWL', 9.5),
            ('B', 'Haris Rauf', 'BOWL', 9.0), ('B', 'Naseem Shah', 'BOWL', 8.5)
        ) AS s(side, name, role, credits)));
END $$;
