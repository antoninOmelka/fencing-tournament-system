import "@/app/styles/global/global.css";
import { StyledTableRow, StyledTableCell } from "@/app/styles/shared/tables";
import { Group } from "@/app/types/group";
import { Participant } from "@/app/types/participant";
import {
  BoutCell,
  PendingBout,
  applyScorePick,
  canEditCell,
  cellDisplay,
  enteredScore,
  pairIsDraw,
  sameBout,
} from "@/app/lib/boutScoreEntry";
import { calculateStats } from "@/app/lib/calculateStats";
import { matchesFromResults } from "@/app/lib/matchesFromResults";
import { updateResultCell } from "@/app/lib/updateResultCell";
import {
  Alert,
  Paper,
  Popper,
  Table,
  TableBody,
  TableContainer,
  TableHead,
} from "@mui/material";
import { useEffect, useRef, useState } from "react";

type EditableGroupTableProps = {
  group: Group;
  onGroupChange: (updatedGroup: Group) => void;
  setIsValid: (isValid: boolean) => void;
};

const TOUCHES = [0, 1, 2, 3, 4, 5];

function cellKey(row: number, col: number): string {
  return `${row}:${col}`;
}

function EditableGroupTable({
  group,
  onGroupChange,
  setIsValid,
}: EditableGroupTableProps) {
  const [openCell, setOpenCell] = useState<BoutCell | null>(null);
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [pending, setPending] = useState<PendingBout | null>(null);
  const anchors = useRef(new Map<string, HTMLButtonElement>());
  const { participants } = group;
  const results = group.results || [];
  const stats = calculateStats(group);
  const draw = pairIsDraw(pending);

  useEffect(() => {
    setIsValid(pending === null);
  }, [pending, setIsValid]);

  useEffect(() => {
    if (!openCell) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }
      if (target.closest("[data-score-picker], [data-result-cell]")) {
        return;
      }
      if (pending) {
        return;
      }
      setOpenCell(null);
      setAnchorEl(null);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () =>
      document.removeEventListener("pointerdown", onPointerDown, true);
  }, [openCell, pending]);

  const focusCell = (row: number, col: number, node?: HTMLElement | null) => {
    const anchor = node ?? anchors.current.get(cellKey(row, col)) ?? null;
    if (anchor) {
      anchor.scrollIntoView({ block: "nearest", inline: "nearest" });
      // room for the pad under this cell and, when needed, under its partner
      const spaceBelow =
        window.innerHeight - anchor.getBoundingClientRect().bottom;
      const needed = 300;
      if (spaceBelow < needed) {
        window.scrollBy(0, needed - spaceBelow);
      }
    }
    setOpenCell({ row, col });
    setAnchorEl(anchor);
  };

  const closePicker = () => {
    setOpenCell(null);
    setAnchorEl(null);
  };

  const writeCells = (
    writes: Array<{ row: number; col: number; value: string }>,
  ) => {
    if (writes.length === 0) {
      return;
    }
    const matrix = writes.reduce(
      (current, write) =>
        updateResultCell(current, write.row, write.col, write.value),
      results,
    );
    onGroupChange({
      ...group,
      results: matrix,
      matches: matchesFromResults(participants, group.matches || [], matrix),
    });
  };

  const handleCellClick = (
    row: number,
    col: number,
    node: HTMLButtonElement,
  ) => {
    if (!canEditCell(pending, row, col)) {
      return;
    }
    if (openCell?.row === row && openCell.col === col && pending === null) {
      closePicker();
      return;
    }
    focusCell(row, col, node);
  };

  const handlePick = (score: number) => {
    if (!openCell) {
      return;
    }
    const next = applyScorePick(openCell, pending, results, score);
    writeCells(next.writes);
    setPending(next.pending);
    if (next.open) {
      focusCell(next.open.row, next.open.col);
    } else {
      closePicker();
    }
  };

  const handleClear = () => {
    if (!openCell) {
      return;
    }
    const { row, col } = openCell;
    const writes: Array<{ row: number; col: number; value: string }> = [];
    if ((results[row]?.[col] ?? "") !== "") {
      writes.push({ row, col, value: "" });
    }
    if ((results[col]?.[row] ?? "") !== "") {
      writes.push({ row: col, col: row, value: "" });
    }
    writeCells(writes);
    setPending(null);
    closePicker();
  };

  const openName = openCell ? participants[openCell.row]?.name : "";
  const opponentName = openCell ? participants[openCell.col]?.name : "";
  const selected =
    openCell === null
      ? null
      : enteredScore(results, pending, openCell.row, openCell.col);
  const canClear =
    openCell !== null &&
    (pending !== null ||
      (results[openCell.row]?.[openCell.col] ?? "") !== "" ||
      (results[openCell.col]?.[openCell.row] ?? "") !== "");

  return (
    <>
      <TableContainer className="group-table" component={Paper}>
        <Table size="medium">
          <TableHead>
            <StyledTableRow>
              <StyledTableCell>Fencer</StyledTableCell>
              <StyledTableCell className="center"></StyledTableCell>
              {participants.map((participant: Participant) => (
                <StyledTableCell className="result" key={participant.id}>
                  {participant.groupRanking}
                </StyledTableCell>
              ))}
              <StyledTableCell className="stat">V</StyledTableCell>
              <StyledTableCell className="stat">V/M</StyledTableCell>
              <StyledTableCell className="stat">Scored</StyledTableCell>
              <StyledTableCell className="stat">Received</StyledTableCell>
              <StyledTableCell className="stat">Index</StyledTableCell>
            </StyledTableRow>
          </TableHead>
          <TableBody>
            {participants.map(
              (participant: Participant, participantIndex: number) => (
                <StyledTableRow key={participant.id}>
                  <StyledTableCell>{participant.name}</StyledTableCell>
                  <StyledTableCell className="center">
                    {participantIndex + 1}
                  </StyledTableCell>
                  {participants.map((_, resultIndex) => {
                    const text = cellDisplay(
                      results,
                      pending,
                      participantIndex,
                      resultIndex,
                    );
                    const open =
                      openCell?.row === participantIndex &&
                      openCell.col === resultIndex;
                    const partner =
                      openCell !== null &&
                      openCell.row === resultIndex &&
                      openCell.col === participantIndex;
                    const locked = !canEditCell(
                      pending,
                      participantIndex,
                      resultIndex,
                    );
                    const tone = cellTone(
                      text,
                      pending,
                      participantIndex,
                      resultIndex,
                    );
                    return (
                      <StyledTableCell
                        className="result"
                        key={`${participant.id}-${resultIndex}`}
                      >
                        {participantIndex === resultIndex ? (
                          <div className="group-table-diagonal"></div>
                        ) : (
                          <button
                            type="button"
                            className={`result-cell-button${tone}${open ? " is-open" : ""}${partner ? " is-pair" : ""}`}
                            data-result-cell=""
                            ref={(node) => {
                              const key = cellKey(
                                participantIndex,
                                resultIndex,
                              );
                              if (node) {
                                anchors.current.set(key, node);
                              } else {
                                anchors.current.delete(key);
                              }
                            }}
                            aria-expanded={open}
                            aria-label={`${participant.name} versus ${participants[resultIndex]?.name ?? ""}${text ? `, ${text}` : ", no score"}`}
                            disabled={locked}
                            onClick={(event) =>
                              handleCellClick(
                                participantIndex,
                                resultIndex,
                                event.currentTarget,
                              )
                            }
                          >
                            {text}
                          </button>
                        )}
                      </StyledTableCell>
                    );
                  })}
                  <StyledTableCell className="stat">
                    {stats[participantIndex].wins}
                  </StyledTableCell>
                  <StyledTableCell className="stat">
                    {(stats[participantIndex].winsRate || 0).toFixed(2)}
                  </StyledTableCell>
                  <StyledTableCell className="stat">
                    {stats[participantIndex].pointsScored}
                  </StyledTableCell>
                  <StyledTableCell className="stat">
                    {stats[participantIndex].pointsReceived}
                  </StyledTableCell>
                  <StyledTableCell className="stat">
                    {stats[participantIndex].index}
                  </StyledTableCell>
                </StyledTableRow>
              ),
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Popper
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        placement="bottom"
        popperOptions={{ strategy: "fixed" }}
        modifiers={[
          { name: "offset", options: { offset: [0, 8] } },
          { name: "flip", enabled: false },
          {
            name: "preventOverflow",
            options: { padding: 8, altAxis: true, tether: false },
          },
          {
            name: "clearPartner",
            enabled: true,
            phase: "main",
            requires: ["preventOverflow"],
            fn({ state }) {
              const offsets = state.modifiersData.popperOffsets;
              if (!offsets) {
                return;
              }
              const partner = document.querySelector(
                ".result-cell-button.is-pair",
              );
              if (!partner) {
                return;
              }
              const partnerRect = partner.getBoundingClientRect();
              const top = offsets.y;
              const bottom = top + state.rects.popper.height;
              if (partnerRect.bottom > top && partnerRect.top < bottom) {
                offsets.y = partnerRect.bottom + 8;
              }
            },
          },
        ]}
      >
        <Paper className="score-picker" data-score-picker="" elevation={8}>
          <div className="score-picker-names">
            <span className="score-picker-fencer score-picker-fencer-active">
              {openName}
            </span>
            <span className="score-picker-vs">vs</span>
            <span className="score-picker-fencer">{opponentName}</span>
          </div>
          <div className="score-picker-scores" role="group" aria-label="Score">
            {TOUCHES.map((score) => (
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
          {draw && (
            <p className="score-picker-note">
              A draw is not allowed. Choose a different score.
            </p>
          )}
          {canClear && (
            <button
              type="button"
              className="score-picker-clear"
              onClick={handleClear}
            >
              Clear bout
            </button>
          )}
        </Paper>
      </Popper>

      {pending && (
        <Alert
          className="group-table-error"
          severity={draw ? "error" : "info"}
          variant="outlined"
        >
          {draw
            ? "A draw is not allowed. These two scores stay editable until one fencer is ahead."
            : "Finish this bout before editing another one."}
        </Alert>
      )}
    </>
  );
}

function cellTone(
  text: string,
  pending: PendingBout | null,
  row: number,
  col: number,
): string {
  if (pending && sameBout({ row, col }, pending)) {
    const own = pending.scores[row];
    const other = pending.scores[col];
    if (own !== undefined && other !== undefined && own === other) {
      return " is-draw";
    }
    if (own !== undefined && other === undefined) {
      return " is-pending";
    }
  }
  if (text.startsWith("V")) {
    return " is-victory";
  }
  if (text.startsWith("D")) {
    return " is-defeat";
  }
  return "";
}

export default EditableGroupTable;
