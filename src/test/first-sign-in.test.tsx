import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { afterSignIn, clearUser, getUser, needsSetup, setUser, type AuthUser } from "@/lib/auth";
import RegisterSeller from "@/pages/RegisterSeller";
import Welcome from "@/pages/Welcome";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useSyncExternalStore } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ update: vi.fn(() => Promise.resolve()), submit: vi.fn(() => Promise.resolve()), auth: { currentUser: { uid: "g1" } } }));
vi.mock("@/lib/firebase", () => ({ isFirebaseConfigured: true, auth: mocks.auth, db: {}, storage: {} }));
vi.mock("@/lib/firestore/users", () => ({ updateUserProfile: mocks.update, createUserProfile: vi.fn(), ensureUserProfile: vi.fn() }));
vi.mock("@/lib/firestore/workflows", () => ({ submitVerification: mocks.submit }));
vi.mock("@/hooks/useCategories", () => ({ useCategories: () => ({ categories: [{ id: "c", name: "Repairs" }], loading: false }) }));
vi.mock("@/hooks/usePlatformSettings", () => ({ usePlatformSettings: () => ({ newSellerApplications: true }) }));
vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    user: useSyncExternalStore((cb) => { window.addEventListener("needly-auth-change", cb); return () => window.removeEventListener("needly-auth-change", cb); }, getUser),
    loading: false, error: null,
  }),
}));

const google: AuthUser = { id: "g1", name: "Ama Perera", email: "ama@example.com", phone: "", role: "buyer", district: "Colombo", verified: false, joinedAt: "2026-12-31" };
const mount = (path: string) => render(<MemoryRouter initialEntries={[path]}><Routes>
  <Route path="/welcome" element={<Welcome />} />
  <Route path="/register/seller" element={<RegisterSeller />} />
  <Route path="/dashboard/buyer" element={<ProtectedRoute><p>buyer home</p></ProtectedRoute>} />
  <Route path="/dashboard/seller" element={<p>seller home</p>} />
  <Route path="/service/1" element={<p>the service</p>} />
</Routes></MemoryRouter>);
const type = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

beforeEach(() => { vi.clearAllMocks(); clearUser(); });

it("sends only unfinished accounts to the welcome form", () => {
  expect(needsSetup(google)).toBe(true);
  expect(afterSignIn(google, "/service/1")).toBe("/welcome?redirect=%2Fservice%2F1");
  expect(afterSignIn(google, "/register/seller")).toBe("/register/seller");
  expect(afterSignIn({ ...google, phone: "0771234567" })).toBe("/dashboard/buyer");
  expect(afterSignIn({ ...google, role: "seller" })).toBe("/dashboard/seller");
  expect(afterSignIn({ ...google, role: "admin" })).toBe("/admin");
});

it("asks a new Google user, saves the buyer form and returns to the page they wanted", async () => {
  setUser(google);
  mount("/welcome?redirect=%2Fservice%2F1");
  fireEvent.click(screen.getByRole("button", { name: /I need a service/ }));
  type("Phone", "077 123 4567");
  type("City", "Kandy");
  fireEvent.submit(screen.getByRole("button", { name: "Save and continue" }).closest("form")!);
  expect(await screen.findByText("the service")).toBeInTheDocument();
  expect(mocks.update).toHaveBeenCalledWith("g1", { name: "Ama Perera", phone: "0771234567", district: "Kandy" });
});

it("stops an unfinished account at the welcome form when it opens a dashboard", () => {
  setUser(google);
  mount("/dashboard/buyer");
  expect(screen.getByText("How will you use Needlyy?")).toBeInTheDocument();
});

it("turns the same account into a seller without asking for a password", async () => {
  setUser(google);
  const { container } = mount("/welcome");
  fireEvent.click(screen.getByRole("button", { name: /I offer a service/ }));
  expect(await screen.findByText("ama@example.com")).toBeInTheDocument();
  expect(screen.queryByLabelText("Password")).toBeNull();
  const submit = () => fireEvent.submit(container.querySelector("form")!);
  expect(screen.getByLabelText("Full name")).toHaveValue("Ama Perera");
  type("Phone", "0771234567");
  submit();
  type("Primary category", "Repairs");
  type("City", "Kandy");
  submit();
  // jsdom does not put chosen files into FormData, so hand them over directly.
  const read = FormData.prototype.get;
  vi.spyOn(FormData.prototype, "get").mockImplementation(function (this: FormData, key: string) {
    return ["idFront", "idBack", "selfie"].includes(key) ? new File(["x"], `${key}.png`, { type: "image/png" }) : read.call(this, key);
  });
  submit();
  expect(await screen.findByText("seller home")).toBeInTheDocument();
  expect(mocks.update).toHaveBeenCalledWith("g1", expect.objectContaining({ role: "seller", verified: false, phone: "0771234567", district: "Kandy", sellerCategory: "Repairs", sellerType: "individual" }));
  await waitFor(() => expect(mocks.submit).toHaveBeenCalledOnce());
});

it("keeps existing sellers out of the seller sign-up form", async () => {
  setUser({ ...google, role: "seller" });
  mount("/register/seller");
  expect(await screen.findByText("seller home")).toBeInTheDocument();
});
