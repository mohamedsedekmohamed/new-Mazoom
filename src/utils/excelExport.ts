import toast from "react-hot-toast";

export interface ExcelColumn<T> {
  header: string;
  accessor: (row: T, index: number) => string | number | boolean | null | undefined;
}

/**
 * xlsx (~220 KB gzipped) and file-saver are loaded only when the user actually exports,
 * instead of shipping with every page that has an Excel button.
 */
export async function exportToExcel<T>(params: {
  data: T[];
  columns: ExcelColumn<T>[];
  fileName: string;
  sheetName?: string;
}): Promise<void> {
  let XLSX: typeof import("xlsx");
  let saveAs: typeof import("file-saver").saveAs;
  try {
    const [xlsx, fileSaver] = await Promise.all([import("xlsx"), import("file-saver")]);
    XLSX = xlsx;
    // file-saver is CommonJS (`module.exports = saveAs`): depending on the bundler it arrives as `saveAs` or `default`
    saveAs = fileSaver.saveAs ?? (fileSaver as unknown as { default: typeof fileSaver.saveAs }).default;
  } catch {
    toast.error("تعذر تحميل أداة Excel، تحقق من الاتصال وحاول مرة أخرى");
    return;
  }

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
