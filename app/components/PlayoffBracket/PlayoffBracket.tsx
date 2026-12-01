import "@/app/styles/global/global.css";

import { memo, useEffect, useRef, useState } from "react";
import { Paper, Popper } from "@mui/material";
import {
  PlayoffMatchView,
  PlayoffSideView,
  PlayoffView,
} from "@/app/types/playoffView";

type PlayoffBracketProps = {
  view: PlayoffView;
  onScore?: (matchId: number, participantId: number, score: number) => void;
};

type OpenScore = {
  matchId: number;
  participantId: number;
  // touches already known for this bout, including the one just tapped
  scores: { [participantId: number]: number };
  // the other fencer, opened after this score; null once theirs is showing
  nextParticipantId: number | null;
};

const SCORE_ROWS = [
  [0, 1, 2, 3, 4, 5],
  [6, 7, 8, 9, 10, 11],
  [12, 13, 14, 15],
];

function findMatch(
  view: PlayoffView,
  matchId: number,
): PlayoffMatchView | null {
  for (const round of view.rounds) {
    const match = round.matches.find((item) => item.id === matchId);
    if (match) {
      return match;
    }
  }
  return null;
}

function otherSide(
  match: PlayoffMatchView,
  participantId: number,
): PlayoffSideView {
  return match.first.participantId === participantId
    ? match.second
    : match.first;
}

function knownScores(match: PlayoffMatchView): {
  [participantId: number]: number;
} {
  const scores: { [participantId: number]: number } = {};
  for (const side of [match.first, match.second]) {
    if (side.participantId !== null && side.score !== null) {
      scores[side.participantId] = side.score;
    }
  }
  return scores;
}

function sideClassName(
  side: PlayoffSideView,
  isSelectable: boolean,
  tone: "winner" | "loser" | null,
  isOpen: boolean,
): string {
  const classes = ["playoff-side"];
  if (side.participantId === null) classes.push("placeholder");
  if (tone === "winner") classes.push("winner");
  if (tone === "loser") classes.push("loser");
  if (isSelectable) classes.push("selectable");
  if (isOpen) classes.push("is-open");
  return classes.join(" ");
}

// Green and red wait until both touches are in. The higher score wins;
// a bye still shows the fencer who advanced without a bout.
function sideTone(
  match: PlayoffMatchView,
  side: PlayoffSideView,
  firstScore: number | null,
  secondScore: number | null,
): "winner" | "loser" | null {
  const hasOpponent =
    match.first.participantId !== null && match.second.participantId !== null;
  if (!hasOpponent) {
    return side.isWinner ? "winner" : null;
  }
  if (
    firstScore === null ||
    secondScore === null ||
    firstScore === secondScore
  ) {
    return null;
  }
  const mine =
    side.participantId === match.first.participantId ? firstScore : secondScore;
  const theirs =
    side.participantId === match.first.participantId ? secondScore : firstScore;
  if (mine > theirs) return "winner";
  if (mine < theirs) return "loser";
  return null;
}

function PlayoffBracket({ view, onScore }: PlayoffBracketProps) {
  const [open, setOpen] = useState<OpenScore | null>(null);
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const matchRefs = useRef(new Map<number, HTMLDivElement>());

  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }
      if (target.closest("[data-playoff-score-picker], [data-playoff-side]")) {
        return;
      }
      setOpen(null);
      setAnchorEl(null);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () =>
      document.removeEventListener("pointerdown", onPointerDown, true);
  }, [open]);

  function focusMatch(matchId: number) {
    const anchor = matchRefs.current.get(matchId) ?? null;
    if (anchor) {
      anchor.scrollIntoView({ block: "nearest", inline: "nearest" });
      const spaceBelow =
        window.innerHeight - anchor.getBoundingClientRect().bottom;
      if (spaceBelow < 230) {
        window.scrollBy(0, 230 - spaceBelow);
      }
    }
    setAnchorEl(anchor);
  }

  function handleSideClick(match: PlayoffMatchView, side: PlayoffSideView) {
    if (!onScore || side.participantId === null) {
      return;
    }
    const scores = {
      ...knownScores(match),
      ...(open?.matchId === match.id ? open.scores : {}),
    };
    const opponent = otherSide(match, side.participantId);
    const opponentKnown =
      opponent.participantId !== null &&
      scores[opponent.participantId] !== undefined;
    setOpen({
      matchId: match.id,
      participantId: side.participantId,
      scores,
      nextParticipantId: opponentKnown ? null : opponent.participantId,
    });
    focusMatch(match.id);
  }

  function handlePick(score: number) {
    if (!open || !onScore) {
      return;
    }
    onScore(open.matchId, open.participantId, score);
    const scores = { ...open.scores, [open.participantId]: score };
    const match = findMatch(view, open.matchId);
    const opponent =
      match === null ? null : otherSide(match, open.participantId);
    const opponentScore =
      opponent?.participantId == null
        ? null
        : (scores[opponent.participantId] ?? null);

    if (opponent?.participantId != null && opponentScore === null) {
      setOpen({
        matchId: open.matchId,
        participantId: opponent.participantId,
        scores,
        nextParticipantId: null,
      });
      focusMatch(open.matchId);
      return;
    }
    if (opponentScore !== null && opponentScore === score) {
      setOpen({ ...open, scores, nextParticipantId: null });
      return;
    }
    setOpen(null);
    setAnchorEl(null);
  }

  const openMatch = open ? findMatch(view, open.matchId) : null;
  const scoringSide =
    open && openMatch
      ? openMatch.first.participantId === open.participantId
        ? openMatch.first
        : openMatch.second
      : null;
  const opponentSide =
    open && openMatch ? otherSide(openMatch, open.participantId) : null;
  const selected =
    open === null ? null : (open.scores[open.participantId] ?? null);
  const opponentScore =
    open === null || opponentSide?.participantId == null
      ? null
      : (open.scores[opponentSide.participantId] ?? null);
  const isDraw =
    selected !== null && opponentScore !== null && selected === opponentScore;

  function shownScore(matchId: number, side: PlayoffSideView): number | null {
    if (
      open &&
      open.matchId === matchId &&
      side.participantId !== null &&
      open.scores[side.participantId] !== undefined
    ) {
      return open.scores[side.participantId];
    }
    return side.score;
  }

  function renderSide(match: PlayoffMatchView, side: PlayoffSideView) {
    const isSelectable =
      match.isSelectable && side.participantId !== null && !!onScore;
    const isOpen =
      open !== null &&
      open.matchId === match.id &&
      open.participantId === side.participantId;
    const score = shownScore(match.id, side);
    const tone = sideTone(
      match,
      side,
      shownScore(match.id, match.first),
      shownScore(match.id, match.second),
    );

    return (
      <button
        type="button"
        className={sideClassName(side, isSelectable, tone, isOpen)}
        data-playoff-side=""
        disabled={!isSelectable}
        aria-label={`${side.label}${score !== null ? `, ${score}` : ""}`}
        onClick={() => handleSideClick(match, side)}
      >
        <span className="playoff-seed">{side.seed}</span>
        <span className="playoff-label">{side.label}</span>
        {score !== null && <span className="playoff-score">{score}</span>}
      </button>
    );
  }

  return (
    <div className="playoff-container">
      {view.rounds.map((round) => (
        <div key={round.title} className="playoff-round">
          <h2 className="playoff-round-title">{round.title}</h2>
          <div className="playoff-matches">
            {round.matches.map((match) => (
              <div key={match.id} className="playoff-slot">
                <div
                  className="playoff-match"
                  ref={(node) => {
                    if (node) {
                      matchRefs.current.set(match.id, node);
                    } else {
                      matchRefs.current.delete(match.id);
                    }
                  }}
                >
                  {renderSide(match, match.first)}
                  {renderSide(match, match.second)}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      <Popper
        open={Boolean(anchorEl && open)}
        anchorEl={anchorEl}
        placement="bottom"
        popperOptions={{ strategy: "fixed" }}
        modifiers={[
          { name: "offset", options: { offset: [0, 8] } },
          { name: "flip", enabled: false },
          {
            name: "preventOverflow",
            options: {
              padding: 8,
              altAxis: true,
              tether: false,
              boundary: "viewport",
            },
          },
        ]}
      >
        <Paper
          className="playoff-score-picker"
          data-playoff-score-picker=""
          elevation={8}
        >
          <div className="playoff-score-names">
            <span className="playoff-score-fencer playoff-score-fencer-active">
              {scoringSide?.label}
            </span>
            <span className="playoff-score-vs">vs</span>
            <span className="playoff-score-fencer">{opponentSide?.label}</span>
          </div>
          <div className="playoff-score-rows" role="group" aria-label="Score">
            {SCORE_ROWS.map((row) => (
              <div key={row[0]} className="playoff-score-row">
                {row.map((score) => (
                  <button
                    key={score}
                    type="button"
                    className={selected === score ? "is-selected" : ""}
                    aria-pressed={selected === score}
                    onClick={() => handlePick(score)}
                  >
                    {score}
                  </button>
                ))}
              </div>
            ))}
          </div>
          {isDraw && (
            <p className="playoff-score-note">
              Scores can&apos;t be equal. Choose a different score.
            </p>
          )}
        </Paper>
      </Popper>
    </div>
  );
}

export default memo(PlayoffBracket);
