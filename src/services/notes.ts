import "server-only";

import { deleteOwnedNote, insertOwnedNote, updateOwnedNote } from "@/db/queries/notes";
import type { CreateNoteInput, DeleteNoteInput, UpdateNoteInput } from "@/schemas/note";
import { getCurrentUserBilling } from "@/services/billing";
import { BILLING_FEATURES, FREE_NOTE_LIMIT } from "@/lib/billing/config";

export async function deleteNoteForUser(userId: string, input: DeleteNoteInput) {
  return deleteOwnedNote(userId, input.noteId);
}

export async function updateNoteForUser(userId: string, input: UpdateNoteInput) {
  return updateOwnedNote(userId, input);
}

// userId must come from the verified Clerk session, never the client payload.
export async function createNoteForUser(userId: string, input: CreateNoteInput) {
  const billing = await getCurrentUserBilling();
  if (!billing || billing.userId !== userId) throw new Error("Authenticated billing identity required.");
  return insertOwnedNote(userId, input, billing.features[BILLING_FEATURES.unlimitedNotes] ? null : FREE_NOTE_LIMIT);
}
