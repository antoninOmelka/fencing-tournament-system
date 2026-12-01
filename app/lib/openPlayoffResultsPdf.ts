import autoTable from "jspdf-autotable";
import { createPdfDocument, PDF_FONT } from "./createPdfDocument";
import { formatPlayoffPlace } from "./isPlayoffComplete";
import { PlayoffStandingRow } from "../types/playoffView";

function medalFill(place: number): [number, number, number] | null {
  if (place === 1) return [243, 211, 107];
  if (place === 2) return [213, 216, 220];
  if (place === 3) return [224, 180, 138];
  return null;
}

export async function openPlayoffResultsPdf(
  rows: PlayoffStandingRow[],
): Promise<void> {
  const doc = await createPdfDocument();
  doc.text("Playoff Results", 14, 15);
  autoTable(doc, {
    startY: 20,
    styles: { font: PDF_FONT },
    head: [["Place", "Name", "Year", "Club"]],
    body: rows.map((row) => [
      formatPlayoffPlace(row.place),
      row.name,
      row.year ?? "",
      row.club,
    ]),
    didParseCell: (data) => {
      if (data.section !== "body") {
        return;
      }
      const fill = medalFill(rows[data.row.index]?.place);
      if (fill) {
        data.cell.styles.fillColor = fill;
      }
    },
  });
  window.open(doc.output("bloburl"), "_blank");
}
