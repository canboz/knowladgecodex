import { NoteDialog } from "./note-dialog";

export function CreateNoteDialog({ knowledgeBaseId }: { knowledgeBaseId: string }) {
  return <NoteDialog mode="create" knowledgeBaseId={knowledgeBaseId} />;
}
