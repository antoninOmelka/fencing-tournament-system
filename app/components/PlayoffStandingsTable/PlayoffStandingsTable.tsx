import "@/app/styles/global/global.css";

import {
  Table,
  TableBody,
  TableContainer,
  TableHead,
  Paper,
} from "@mui/material";
import { StyledTableRow, StyledTableCell } from "@/app/styles/shared/tables";
import { formatPlayoffPlace } from "@/app/lib/isPlayoffComplete";
import { PlayoffStandingRow } from "@/app/types/playoffView";

type PlayoffStandingsTableProps = {
  rows: PlayoffStandingRow[];
};

function medalClass(place: number): string {
  if (place === 1) return "medal-gold";
  if (place === 2) return "medal-silver";
  if (place === 3) return "medal-bronze";
  return "";
}

function PlayoffStandingsTable({ rows }: PlayoffStandingsTableProps) {
  return (
    <TableContainer className="group-table playoff-standings" component={Paper}>
      <Table size="medium">
        <TableHead>
          <StyledTableRow>
            <StyledTableCell className="order">#</StyledTableCell>
            <StyledTableCell>Name</StyledTableCell>
            <StyledTableCell>Year</StyledTableCell>
            <StyledTableCell>Club</StyledTableCell>
          </StyledTableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <StyledTableRow key={row.id} className={medalClass(row.place)}>
              <StyledTableCell className="order">
                {formatPlayoffPlace(row.place)}
              </StyledTableCell>
              <StyledTableCell>{row.name}</StyledTableCell>
              <StyledTableCell>{row.year}</StyledTableCell>
              <StyledTableCell>{row.club}</StyledTableCell>
            </StyledTableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

export default PlayoffStandingsTable;
