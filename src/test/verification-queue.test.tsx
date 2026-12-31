import Verifications from "@/pages/admin/Verifications";
import AdminDashboard from "@/pages/dashboard/AdminDashboard";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";

vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
const users = [
  { id: "s1", name: "Ravi", businessName: "No Docs Ltd", role: "seller", verified: false, district: "Kandy", email: "s1@example.com" },
  { id: "s2", name: "Nila", businessName: "Sent Docs Ltd", role: "seller", verified: false, district: "Galle", email: "s2@example.com" },
];
vi.mock("@/lib/firebase", () => ({ isFirebaseConfigured: true, auth: {}, db: {}, storage: {} }));
vi.mock("@/hooks/useAllUsers", () => ({ useAllUsers: () => ({ users, loading: false, error: null }) }));
vi.mock("@/hooks/useAllBookings", () => ({ useAllBookings: () => ({ bookings: [], loading: false, error: null }) }));
vi.mock("@/hooks/useCategories", () => ({ useCategories: () => ({ categories: [] }) }));
vi.mock("@/hooks/useServices", () => ({ useServices: () => ({ services: [], loading: false }) }));
vi.mock("@/lib/firestore/disputes", () => ({ subscribeToDisputes: () => () => {} }));
vi.mock("@/lib/firestore/workflows", () => ({
  subscribeVerifications: (cb: (rows: unknown[]) => void) => { cb([{ id: "s2", status: "pending", documents: [], idType: "NIC", identityNumber: "1" }]); return () => {}; },
}));

it("counts only submitted applications on the overview", () => {
  const { container } = render(<MemoryRouter><AdminDashboard /></MemoryRouter>);
  const card = screen.getByText("Verification queue").closest("a")!;
  expect(card).toHaveTextContent(/1\s*1 more yet to send documents/);
  expect(container).toHaveTextContent("Sent Docs Ltd");
  expect(container).not.toHaveTextContent("No Docs Ltd");
});

it("lists sellers who have not sent documents separately", () => {
  render(<MemoryRouter><Verifications /></MemoryRouter>);
  expect(screen.getByText("Waiting for documents (1)")).toBeInTheDocument();
  expect(screen.getByText("No Docs Ltd")).toBeInTheDocument();
});
