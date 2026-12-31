import AdminUsers from "@/pages/admin/Users";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";

const { changeUserRole, me } = vi.hoisted(() => ({ changeUserRole: vi.fn(() => Promise.resolve()), me: { id: "owner", name: "Owner", role: "developer" } }));
vi.mock("@/lib/firebase", () => ({ isFirebaseConfigured: true, auth: {}, db: {}, storage: {} }));
vi.mock("@/lib/auth", () => ({ DEVELOPER_EMAIL: "owner@example.com", getUser: () => me, isDeveloper: () => me.role === "developer", signOutFirebase: vi.fn() }));
vi.mock("@/lib/firestore/admin", () => ({ changeUserRole, setUserStatus: vi.fn() }));
vi.mock("@/lib/firestore/users", () => ({
  subscribeToUsers: (cb: (rows: unknown[]) => void) => {
    cb([
      { id: "owner", name: "Owner", email: "owner@example.com", role: "buyer" },
      { id: "a", name: "Ama", email: "ama@example.com", role: "buyer" },
      { id: "b", name: "Bala", email: "bala@example.com", role: "admin" },
    ]);
    return () => {};
  },
}));
const mount = () => render(<MemoryRouter initialEntries={["/admin/users"]}><AdminUsers /></MemoryRouter>);

beforeEach(() => { changeUserRole.mockClear(); me.role = "developer"; me.id = "owner"; });

it("lets the owner make someone an admin by email, after confirming", async () => {
  mount();
  fireEvent.change(screen.getByLabelText("Account email"), { target: { value: " AMA@example.com " } });
  fireEvent.click(screen.getByRole("button", { name: "Give role" }));
  expect(changeUserRole).not.toHaveBeenCalled();
  fireEvent.click(await screen.findByRole("button", { name: "Change role" }));
  await waitFor(() => expect(changeUserRole).toHaveBeenCalledWith(expect.objectContaining({ id: "a" }), "buyer", "admin"));
});

it("lets the owner remove an admin from the list but never change the owner", async () => {
  mount();
  expect(screen.queryByLabelText("Role for Owner")).toBeNull();
  fireEvent.change(screen.getByLabelText("Role for Bala"), { target: { value: "buyer" } });
  fireEvent.click(await screen.findByRole("button", { name: "Change role" }));
  await waitFor(() => expect(changeUserRole).toHaveBeenCalledWith(expect.objectContaining({ id: "b" }), "admin", "buyer"));
});

it("gives ordinary admins no role controls and no power over other admins", () => {
  me.role = "admin"; me.id = "c";
  mount();
  expect(screen.queryByLabelText("Role for Ama")).toBeNull();
  expect(screen.queryByLabelText("Account email")).toBeNull();
  expect(screen.getByRole("button", { name: "Suspend Bala" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Suspend Ama" })).toBeEnabled();
});
