import { adminAction } from "@/lib/firestore/admin";
import { db } from "@/lib/firebase";
import {
addDoc,
arrayUnion,
collection,
doc,
onSnapshot,
orderBy,
query,
serverTimestamp,
updateDoc,
where,
type Timestamp,
} from "firebase/firestore";

export const DISPUTES_COL = "disputes";

export type DisputeStatus = "open" | "investigating" | "resolved" | "closed";
export type DisputeType = "no_show" | "quality" | "payment" | "fraud" | "other";

export interface FSDisputeMessage {
  from: "buyer" | "seller" | "admin";
  text: string;
  /** ISO string — array elements cannot hold a serverTimestamp sentinel */
  at: string;
}

export interface FSDispute {
  id: string;
  orderId: string;
  type: DisputeType;
  status: DisputeStatus;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  service: string;
  amount: number;
  description: string;
  messages: FSDisputeMessage[];
  resolution?: string;
  createdAt: Timestamp;
}

export async function raiseDispute(
  dispute: Omit<FSDispute, "id" | "createdAt" | "status" | "messages">
): Promise<string> {
  const ref = await addDoc(collection(db, DISPUTES_COL), {
    ...dispute,
    status: "open",
    messages: [],
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function addDisputeMessage(
  id: string,
  message: FSDisputeMessage,
  status?: DisputeStatus
): Promise<void> {
  const changes = { messages: arrayUnion(message), ...(status ? { status } : {}) };
  if (message.from === "admin") await adminAction("Replied to dispute", id, message.text, (batch) => batch.update(doc(db, DISPUTES_COL, id), changes));
  else await updateDoc(doc(db, DISPUTES_COL, id), changes);
}

export async function setDisputeStatus(
  id: string,
  status: DisputeStatus,
  resolution?: string
): Promise<void> {
  await adminAction(status === "resolved" ? "Resolved dispute" : "Closed dispute", id, resolution ?? "", (batch) =>
    batch.update(doc(db, DISPUTES_COL, id), { status, ...(resolution ? { resolution } : {}) }));
}

export function subscribeToDisputes(
  callback: (disputes: FSDispute[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const q = query(collection(db, DISPUTES_COL), orderBy("createdAt", "desc"));
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map((d) => ({ ...d.data(), id: d.id } as FSDispute))),
    (err) => onError?.(err)
  );
}

export function subscribeBookingDisputes(orderId:string,uid:string,perspective:"buyer"|"seller",callback:(disputes:FSDispute[])=>void,onError:(error:unknown)=>void) {
 return onSnapshot(query(collection(db,DISPUTES_COL),where("orderId","==",orderId),where(perspective==="buyer"?"buyerId":"sellerId","==",uid)),snap=>callback(snap.docs.map(doc=>({...doc.data(),id:doc.id}) as FSDispute)),onError);
}
