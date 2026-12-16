import { relations } from "drizzle-orm";
import { knowledgeBases } from "./knowledge-bases";
import { notes } from "./notes";

export const knowledgeBasesRelations = relations(knowledgeBases, ({ many }) => ({
  notes: many(notes),
}));

export const notesRelations = relations(notes, ({ one }) => ({
  knowledgeBase: one(knowledgeBases, {
    fields: [notes.knowledgeBaseId],
    references: [knowledgeBases.id],
  }),
}));
