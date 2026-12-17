import { beforeEach, describe, expect, it, vi } from "vitest";

const saved: { blob?: Blob; name?: string } = {};
const fakeSaveAs = (blob: Blob, name: string) => Object.assign(saved, { blob, name });

async function exportWith(fileSaverModule: Record<string, unknown>) {
  vi.resetModules();
  vi.doMock("file-saver", () => fileSaverModule);
  const { exportToExcel } = await import("@/utils/excelExport");
  await exportToExcel({
    data: [{ name: "ريم", mobile: "96596970728" }, { name: "Said", mobile: null }],
    columns: [
      { header: "Name", accessor: (r) => r.name },
      { header: "Mobile", accessor: (r) => r.mobile },
    ],
    fileName: "event_1486_users",
  });
}

// jsdom's Blob has no arrayBuffer(); FileReader works
const readBlob = (blob: Blob) =>
  new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(blob);
  });

async function savedRows() {
  const XLSX = await import("xlsx");
  const wb = XLSX.read(new Uint8Array(await readBlob(saved.blob!)), { type: "array" });
  return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]!]!);
}

beforeEach(() => {
  delete saved.blob;
  delete saved.name;
});

describe("exportToExcel (xlsx loaded on demand)", () => {
  it("saves a workbook with the given columns (file-saver exposed as `saveAs`)", async () => {
    await exportWith({ saveAs: fakeSaveAs, default: fakeSaveAs });
    expect(saved.name).toBe("event_1486_users.xlsx");
    expect(await savedRows()).toEqual([{ Name: "ريم", Mobile: "96596970728" }, { Name: "Said", Mobile: "" }]);
  });

  it("works when the bundler only exposes file-saver's CommonJS export as `default`", async () => {
    await exportWith({ saveAs: undefined, default: fakeSaveAs });
    expect(saved.name).toBe("event_1486_users.xlsx");
  });
});
