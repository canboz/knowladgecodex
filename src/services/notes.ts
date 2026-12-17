import "server-only";

import { deleteOwnedNote, insertOwnedNote, updateOwnedNote } from "@/db/queries/notes";
import type { CreateNoteInput, DeleteNoteInput, UpdateNoteInput } from "@/schemas/note";
import { getNoteAccessLimitForUser } from "@/services/billing";

export async function deleteNoteForUser(userId: string, input: DeleteNoteInput) {
  return deleteOwnedNote(userId, input.noteId);
}

export async function updateNoteForUser(userId: string, input: UpdateNoteInput) {
  return updateOwnedNote(userId, input, await getNoteAccessLimitForUser(userId));
}

// userId must come from the verified Clerk session, never the client payload.
export async function createNoteForUser(userId: string, input: CreateNoteInput) {
  return insertOwnedNote(userId, input, await getNoteAccessLimitForUser(userId));
}
