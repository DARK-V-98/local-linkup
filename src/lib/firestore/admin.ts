import { getUser, type UserRole } from "@/lib/auth";
import { db } from "@/lib/firebase";
import { collection, doc, limit, onSnapshot, orderBy, query, serverTimestamp, writeBatch, type WriteBatch } from "firebase/firestore";

export const ADMIN_LOGS_COL = "adminLogs";

export interface AdminLog {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  target: string;
  detail: string;
  createdAt?: unknown;
}

/** Saves an admin change and its activity log entry together: both happen or neither does. */
export async function adminAction(action: string, target: string, detail: string, apply?: (batch: WriteBatch) => void): Promise<void> {
  const user = getUser();
  if (!user) throw new Error("Please sign in again.");
  const batch = writeBatch(db);
  apply?.(batch);
  batch.set(doc(collection(db, ADMIN_LOGS_COL)), {
    actorId: user.id, actorName: user.name, action, target: target.slice(0, 300), detail: detail.slice(0, 500), createdAt: serverTimestamp(),
  });
  await batch.commit();
}

/** Records a change that was already saved elsewhere. A failed entry never undoes the change. */
export const logAdmin = (action: string, target: string, detail = "") => void adminAction(action, target, detail).catch(() => undefined);

type Person = { id: string; name: string; email?: string };
const label = (person: Person) => (person.email ? `${person.name} (${person.email})` : person.name);

/** Only the owner account may do this. The database rules enforce it. */
export const changeUserRole = (person: Person, from: UserRole, role: "buyer" | "seller" | "admin") =>
  adminAction("Changed role", label(person), `${from} → ${role}`, (batch) => batch.update(doc(db, "users", person.id), { role, updatedAt: serverTimestamp() }));

export const setUserStatus = (person: Person, status: "active" | "suspended" | "pending") =>
  adminAction(status === "suspended" ? "Suspended account" : "Reactivated account", label(person), "", (batch) => batch.update(doc(db, "users", person.id), { status, updatedAt: serverTimestamp() }));

export const removeFeedPost = (id: string, title: string) => adminAction("Removed feed post", title, "", (batch) => batch.delete(doc(db, "feedPosts", id)));
export const removeFeedComment = (postId: string, id: string, text: string) => adminAction("Removed comment", text, "", (batch) => batch.delete(doc(db, "feedPosts", postId, "comments", id)));
export const removeReview = (id: string, author: string, text: string) => adminAction("Removed review", `Review by ${author}`, text, (batch) => batch.delete(doc(db, "reviews", id)));
export const setJobStatus = (id: string, title: string, status: "open" | "closed") =>
  adminAction(status === "closed" ? "Closed job request" : "Reopened job request", title, "", (batch) => batch.update(doc(db, "jobRequests", id), { status }));
export const removeJobRequest = (id: string, title: string) => adminAction("Removed job request", title, "", (batch) => {
  batch.delete(doc(db, "jobRequests", id, "private", "contact"));
  batch.delete(doc(db, "jobRequests", id));
});

/** Newest records of a collection, live. */
export function subscribeRecent<T>(name: "feedPosts" | "reviews" | "jobRequests" | "adminLogs", max: number, callback: (rows: T[]) => void, onError: () => void) {
  return onSnapshot(query(collection(db, name), orderBy("createdAt", "desc"), limit(max)), (snap) => callback(snap.docs.map((d) => ({ ...d.data(), id: d.id }) as T)), onError);
}
