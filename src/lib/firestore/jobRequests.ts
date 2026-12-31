import { db } from "@/lib/firebase";
import {
collection,
doc,
getDoc,
limit,
onSnapshot,
orderBy,
query,
serverTimestamp,
setDoc,
writeBatch,
type Timestamp
} from "firebase/firestore";

export const JOB_REQUESTS_COL = "jobRequests";

export type JobUrgency = "flexible" | "this_week" | "urgent";

/** A buyer's open request for quotes — the "post a job" board. */
export interface FSJobRequest {
  id: string;
  title: string;
  category: string;
  categoryIcon: string;
  description: string;
  budget: string;
  district: string;
  urgency: JobUrgency;
  /** Absent for guest posts, which are allowed on this board */
  authorId?: string;
  authorName: string;
  verified: boolean;
  responses: number;
  status: "open" | "closed";
  createdAt: Timestamp;
}

export async function addJobRequest(
  request: Omit<FSJobRequest, "id" | "createdAt" | "responses" | "status">,
  phone: string
): Promise<string> {
  const ref = doc(collection(db, JOB_REQUESTS_COL));
  const batch = writeBatch(db);
  batch.set(ref, {
    ...request,
    responses: 0,
    status: "open",
    createdAt: serverTimestamp(),
  });
  // Kept out of the public post: only the author, admins and sellers who have quoted can read it.
  batch.set(doc(ref, "private", "contact"), { phone });
  await batch.commit();
  return ref.id;
}

/** The poster's phone number, readable once the signed-in seller has quoted. */
export async function getJobContact(requestId: string): Promise<string> {
  const snap = await getDoc(doc(db, JOB_REQUESTS_COL, requestId, "private", "contact"));
  return snap.exists() ? String(snap.data().phone ?? "") : "";
}

export async function sendJobQuote(requestId:string,uid:string,name:string,message:string) {
  if(!message.trim()||message.length>2000)throw new Error("Use 1–2,000 characters for your quote.");
  const ref=doc(db,JOB_REQUESTS_COL,requestId,"responses",uid);
  const existing=await getDoc(ref);if(existing.exists())throw new Error("You already submitted a quote for this job.");
  await setDoc(ref,{sellerId:uid,sellerName:name,message:message.trim(),createdAt:serverTimestamp()});
}
export function subscribeJobQuotes(requestId:string,callback:(rows:{id:string;sellerName:string;message:string}[])=>void,onError:(error:unknown)=>void) {
  return onSnapshot(collection(db,JOB_REQUESTS_COL,requestId,"responses"),snap=>callback(snap.docs.map(item=>({...item.data(),id:item.id}) as {id:string;sellerName:string;message:string})),onError);
}

export function subscribeToJobRequests(
  callback: (requests: FSJobRequest[]) => void,
  n = 50,
  onError?: (error:unknown)=>void
): () => void {
  const q = query(
    collection(db, JOB_REQUESTS_COL),
    orderBy("createdAt", "desc"),
    limit(n)
  );
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ ...d.data(), id: d.id } as FSJobRequest)));
  },onError);
}
