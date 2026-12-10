import { render, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ rpc: vi.fn(), table: vi.fn() }));
vi.mock("@/team/workspace", () => ({ useWorkspace: () => ({ tabs: { finance: "hidden" }, permissions: [] }) }));
vi.mock("@/team/rpc", async importOriginal => ({ ...await importOriginal<typeof import("@/team/rpc")>(), rpc: mocks.rpc, table: mocks.table }));
vi.mock("@/team/export-controls", () => ({ ExportControls: () => null }));
vi.mock("@/team/shell", () => ({ TeamShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div>, TeamSkeleton: () => null, TeamError: () => null, TeamEmpty: () => null, TeamField: ({ children }: { children: React.ReactNode }) => <label>{children}</label>, TeamInput: (props: React.InputHTMLAttributes<HTMLInputElement>) => <input {...props} />, TeamSelect: (props: React.SelectHTMLAttributes<HTMLSelectElement>) => <select {...props} /> }));
import { OutstandingPage } from "@/team/outstanding";
it("never reads outstanding or firms before actual Finance-tab authorization", async () => {
  const view = render(<OutstandingPage />);
  await waitFor(() => expect(view.container.querySelector("input")).toBeTruthy());
  expect(mocks.rpc).not.toHaveBeenCalled();
  expect(mocks.table).not.toHaveBeenCalled();
  view.unmount();
});