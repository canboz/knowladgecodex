import "server-only";

import { insertOwnedNote, updateOwnedNote } from "@/db/queries/notes";
import type { CreateNoteInput, UpdateNoteInput } from "@/schemas/note";

export async function updateNoteForUser(userId: string, input: UpdateNoteInput) {
  return updateOwnedNote(userId, input);
}

// userId must come from the verified Clerk session, never the client payload.
export async function createNoteForUser(userId: string, input: CreateNoteInput) {
  return insertOwnedNote(userId, input);
}
