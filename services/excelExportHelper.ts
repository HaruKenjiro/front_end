import * as XLSX from "xlsx";

export interface ExportExcelOptions {
  filename: string;
  sheetName?: string;
  headers: string[];
  rows: (string | number | null | undefined)[][];
  colWidths?: { wch: number }[];
}

/**
 * Sanitizes a cell value for Excel:
 * - Numbers stay as numbers (so Excel can SUM and calculate them)
 * - Strings are trimmed and stripped of newlines/tabs that can break cell boundaries
 * - null/undefined becomes empty string
 */
function sanitizeCell(val: string | number | null | undefined): string | number {
  if (val === null || val === undefined) return "";
  if (typeof val === "number") return val;
  return String(val)
    .replace(/\r\n|\r|\n/g, " ")
    .replace(/\t/g, " ")
    .trim();
}

/**
 * Exports tabular data to a genuine Microsoft Excel (.xlsx) file.
 * Each column is strictly placed into its own Excel column (A, B, C…), with auto-fit widths.
 */
export function exportToExcel({
  filename,
  sheetName = "Sheet1",
  headers,
  rows,
  colWidths,
}: ExportExcelOptions): void {
  // Sanitize all values before passing to xlsx
  const sanitizedHeaders = headers.map((h) => sanitizeCell(h) as string);
  const sanitizedRows = rows.map((row) => row.map(sanitizeCell));

  // Construct array-of-arrays: first row = headers, rest = data
  const data: (string | number)[][] = [sanitizedHeaders, ...sanitizedRows];

  // Create worksheet from AOA (Array Of Arrays)
  const worksheet = XLSX.utils.aoa_to_sheet(data);

  // Auto-calculate column widths based on content or use custom widths
  const finalColWidths =
    colWidths ||
    sanitizedHeaders.map((header, colIdx) => {
      let maxLen = String(header).length;
      for (let r = 0; r < sanitizedRows.length; r++) {
        const val = sanitizedRows[r][colIdx];
        if (val !== undefined && val !== null && val !== "") {
          const len = String(val).length;
          if (len > maxLen) maxLen = len;
        }
      }
      // Clamp between 10 and 60 characters wide
      return { wch: Math.min(Math.max(maxLen + 3, 10), 60) };
    });

  worksheet["!cols"] = finalColWidths;

  // Build workbook
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));

  const cleanFilename = filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`;

  // Write directly using SheetJS writeFile (handles download with correct MIME type)
  try {
    XLSX.writeFile(workbook, cleanFilename);
  } catch (err) {
    console.warn("XLSX.writeFile fallback to Blob URL", err);
    const excelBuffer = XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array",
    });
    const blob = new Blob([excelBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = cleanFilename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}
