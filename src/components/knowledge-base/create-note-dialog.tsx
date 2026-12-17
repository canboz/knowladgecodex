import { NoteDialog } from "./note-dialog";

export function CreateNoteDialog({ knowledgeBaseId, disabled = false }: { knowledgeBaseId: string; disabled?: boolean }) {
  return <NoteDialog mode="create" knowledgeBaseId={knowledgeBaseId} disabled={disabled} />;
}
