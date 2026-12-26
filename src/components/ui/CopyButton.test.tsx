import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("react-hot-toast", () => ({
  default: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn() }),
}));

import toast from "react-hot-toast";
import { LocaleProvider } from "@/context/LocaleContext";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { cleanCopyValue, copyKindForHeader, copyText, nodeText } from "@/components/ui/CopyButton";

interface Row {
  id: number;
  name: string;
  mobile: string;
  mobile_code?: string;
  user?: { name?: string };
  status: string;
}
const rows: Row[] = [
  { id: 1, name: "أحمد علي", mobile: "96598840907", mobile_code: "+965", user: { name: "شركة النور" }, status: "مؤكد" },
  { id: 2, name: "سارة", mobile: "", user: {}, status: "معلق" },
];

const writeText = vi.fn();
beforeEach(() => {
  writeText.mockReset();
  writeText.mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  vi.mocked(toast.success).mockClear();
  vi.mocked(toast.error).mockClear();
});
afterEach(cleanup);

const renderTable = (columns: ColumnDef<Row>[]) =>
  render(
    <LocaleProvider>
      <DataTable data={rows} columns={columns} keyExtractor={(r) => r.id} showRowNumbers={false} />
    </LocaleProvider>
  );

describe("copy helpers", () => {
  it("recognises name and phone headers only", () => {
    expect(copyKindForHeader("الاسم")).toBe("name");
    expect(copyKindForHeader("اسم المدعو")).toBe("name");
    expect(copyKindForHeader("العميل")).toBe("name");
    expect(copyKindForHeader("Name")).toBe("name");
    expect(copyKindForHeader("رقم الهاتف")).toBe("phone");
    expect(copyKindForHeader("الجوال")).toBe("phone");
    expect(copyKindForHeader("Mobile Number")).toBe("phone");
    // not a person's name or phone
    expect(copyKindForHeader("الاسم (عربي)")).toBeNull();
    expect(copyKindForHeader("رقم الكرسي")).toBeNull();
    expect(copyKindForHeader("الحالة")).toBeNull();
  });

  it("reads the visible text of a cell and cleans it", () => {
    expect(nodeText(<span dir="ltr">{"+965"} {"98840907"}</span>)).toBe("+965 98840907");
    expect(nodeText(["أحمد", " ", <b key="b">علي</b>])).toBe("أحمد علي");
    expect(cleanCopyValue("\u200e  +965   98840907 \u200f")).toBe("+965 98840907");
    expect(cleanCopyValue("-")).toBeNull();
    expect(cleanCopyValue("N/A")).toBeNull();
    expect(cleanCopyValue("")).toBeNull();
    expect(cleanCopyValue(null)).toBeNull();
  });

  it("falls back to a hidden textarea without the Clipboard API", async () => {
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
    const exec = vi.fn(() => true);
    Object.defineProperty(document, "execCommand", { value: exec, configurable: true });
    expect(await copyText("96598840907")).toBe(true);
    expect(exec).toHaveBeenCalledWith("copy");
    expect(document.querySelector("textarea")).toBeNull();
  });
});

describe("DataTable copy icons", () => {
  it("name and phone columns get an icon that copies the shown text", async () => {
    renderTable([
      { header: "الاسم", accessorKey: "name" },
      { header: "رقم الهاتف", render: (r) => <span dir="ltr">{r.mobile_code ? `${r.mobile_code} ` : ""}{r.mobile || "-"}</span> },
      { header: "الحالة", accessorKey: "status" },
    ]);
    fireEvent.click(screen.getByRole("button", { name: "نسخ الاسم: أحمد علي" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("أحمد علي"));
    expect(toast.success).toHaveBeenCalledWith("تم نسخ الاسم", { id: "copy-value" });
    // the icon confirms the copy
    expect(await screen.findByRole("button", { name: "تم نسخ الاسم: أحمد علي" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "نسخ الرقم: +965 96598840907" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("+965 96598840907"));
    expect(toast.success).toHaveBeenLastCalledWith("تم نسخ الرقم", { id: "copy-value" });

    // second row has no number ("-"): nothing to copy there; other columns never get an icon
    // (a copied button reads "تم نسخ …", so count both forms)
    expect(screen.getAllByRole("button", { name: /نسخ الرقم/ })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: /نسخ الاسم/ })).toHaveLength(2);
    expect(screen.queryByRole("button", { name: /مؤكد/ })).toBeNull();
  });

  it("copyable: false turns it off, true adds it, a function picks the value", async () => {
    renderTable([
      { header: "الاسم", accessorKey: "name", copyable: false },
      { header: "الحالة", accessorKey: "status", copyable: true },
      { header: "العميل", render: (r) => <span>{r.user?.name || "-"} 👤</span>, copyable: (r) => r.user?.name },
    ]);
    expect(screen.queryByRole("button", { name: /نسخ الاسم: أحمد/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "نسخ: مؤكد" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("مؤكد"));
    fireEvent.click(screen.getByRole("button", { name: "نسخ الاسم: شركة النور" }));
    await waitFor(() => expect(writeText).toHaveBeenLastCalledWith("شركة النور"));
    // empty user name → no icon on the second row
    expect(screen.getAllByRole("button", { name: /نسخ الاسم/ })).toHaveLength(1);
  });

  it("says so when copying fails", async () => {
    writeText.mockRejectedValueOnce(new Error("denied"));
    Object.defineProperty(document, "execCommand", { value: () => false, configurable: true });
    renderTable([{ header: "الجوال", accessorKey: "mobile" }]);
    fireEvent.click(screen.getByRole("button", { name: "نسخ الرقم: 96598840907" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("تعذر النسخ، انسخه يدوياً", { id: "copy-value" }));
    expect(toast.success).not.toHaveBeenCalled();
  });
});
