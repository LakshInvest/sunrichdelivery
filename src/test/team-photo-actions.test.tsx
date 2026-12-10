import { fireEvent, render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
const state = vi.hoisted(() => ({ uploading: true }));
vi.mock("@/components/team/ui", () => ({ usePhotoUploading: () => state.uploading, SyncBadge: () => null }));
import { TeamButton } from "@/team/shell";
it("holds the main save action until its photo upload finishes", () => {
  const save = vi.fn();
  const view = render(<TeamButton onClick={save}>Save</TeamButton>);
  fireEvent.click(view.getByRole("button", { name: "Save" }));
  expect(save).not.toHaveBeenCalled();
  state.uploading = false;
  view.rerender(<TeamButton onClick={save}>Save</TeamButton>);
  fireEvent.click(view.getByRole("button", { name: "Save" }));
  expect(save).toHaveBeenCalledOnce();
});
