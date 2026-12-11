import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

export interface ExcelColumn<T> {
  header: string;
  accessor: (row: T, index: number) => string | number | boolean | null | undefined;
}

export function exportToExcel<T>(params: {
  data: T[];
  columns: ExcelColumn<T>[];
  fileName: string;
  sheetName?: string;
}): void {
  const rows = params.data.map((row, idx) => {
    const record: Record<string, string | number | boolean> = {};
    for (const col of params.columns) {
      const value = col.accessor(row, idx);
      record[col.header] = value ?? "";
    }
    return record;
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, params.sheetName || "Sheet1");

  const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8",
  });

  const safeFileName = params.fileName.endsWith(".xlsx")
    ? params.fileName
    : `${params.fileName}.xlsx`;

  saveAs(blob, safeFileName);
}
