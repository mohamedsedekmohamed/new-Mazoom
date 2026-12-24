import { useState } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Modal } from "@/components/ui/Modal";

afterEach(cleanup);

function Harness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>open</button>
      <Modal isOpen={open} onClose={() => setOpen(false)} title="نافذة">
        <button onClick={() => setOpen(false)}>close</button>
      </Modal>
    </>
  );
}
const wait = (ms: number) => act(() => new Promise<void>((r) => setTimeout(r, ms)));
const isShown = () => screen.queryByRole("heading", { name: "نافذة" }) !== null;

describe("Modal", () => {
  it("stays open when first opened after the page has been idle", async () => {
    render(<Harness />);
    // Nothing re-renders the page between its first paint and the click (fast data, no other state)
    await wait(300);
    fireEvent.click(screen.getByText("open"));
    expect(isShown()).toBe(true);
    // …including after its own enter animation (a non-click update)
    await wait(150);
    expect(isShown()).toBe(true);
  });

  it("closes after the exit animation and opens again", async () => {
    render(<Harness />);
    fireEvent.click(screen.getByText("open"));
    await wait(50);
    fireEvent.click(screen.getByText("close"));
    expect(isShown()).toBe(true); // still fading out
    await wait(300);
    expect(isShown()).toBe(false);
    fireEvent.click(screen.getByText("open"));
    await wait(150);
    expect(isShown()).toBe(true);
  });
});
