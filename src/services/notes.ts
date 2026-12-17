import "server-only";

import { insertOwnedNote } from "@/db/queries/notes";
import type { CreateNoteInput } from "@/schemas/note";

// userId must come from the verified Clerk session, never the client payload.
export async function createNoteForUser(userId: string, input: CreateNoteInput) {
  return insertOwnedNote(userId, input);
}
