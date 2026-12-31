import { getFunctions, httpsCallable } from "firebase/functions";

/** Runs a server function and turns technical failures into a message people can act on. */
export async function serverCall<T>(name: string, data: unknown): Promise<T> {
  try {
    return (await httpsCallable<unknown, T>(getFunctions(undefined, "us-central1"), name)(data)).data;
  } catch (error) {
    const code = (error as { code?: string }).code ?? "";
    if (["functions/internal", "functions/not-found", "functions/unavailable", "functions/unknown", "functions/deadline-exceeded"].includes(code))
      throw new Error("This is not available right now. Please try again in a few minutes.");
    throw error;
  }
}
