import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "../../src/db/schema";

async function expectSqlState(operation: PromiseLike<unknown>, code: string) {
  await assert.rejects(async () => await operation, (error: unknown) => {
    const failure = error as { code?: string; cause?: { code?: string } };
    assert.equal(failure.cause?.code ?? failure.code, code);
    return true;
  });
}

test("knowledge base and note migration on isolated PostgreSQL", async (t) => {
  const client = new PGlite();
  t.after(async () => await client.close());
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: "./drizzle" });

  const ownerId = "user_clerk_schema_test";
  const oldTimestamp = new Date("2020-01-01T00:00:00.000Z");
  const [base] = await db.insert(schema.knowledgeBases).values({
    userId: ownerId, title: "Learning PostgreSQL", updatedAt: oldTimestamp,
  }).returning();
  const [otherBase] = await db.insert(schema.knowledgeBases).values({
    userId: "user_another_owner", title: "Other knowledge base",
  }).returning();
  const [note, secondNote, otherNote] = await db.insert(schema.notes).values([
    { knowledgeBaseId: base.id, question: "What is a foreign key?", answer: "A reference to another table.", updatedAt: oldTimestamp },
    { knowledgeBaseId: base.id, question: "What is a UUID?", answer: "A universally unique identifier." },
    { knowledgeBaseId: otherBase.id, question: "Is this separate?", answer: "Yes." },
  ]).returning();

  await t.test("generates UUIDs and timestamps and keeps the Clerk owner ID", async () => {
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    assert.match(base.id, uuid);
    assert.match(note.id, uuid);
    assert.equal(base.userId, ownerId);
    assert.equal(base.description, null);
    assert.ok(base.createdAt instanceof Date);
    assert.ok(note.createdAt instanceof Date);
    assert.ok(secondNote.updatedAt instanceof Date);
    await expectSqlState(db.insert(schema.knowledgeBases).values({ id: base.id, userId: ownerId, title: "Duplicate ID" }), "23505");
  });

  await t.test("loads the one-to-many relation in both directions", async () => {
    const result = await db.query.knowledgeBases.findFirst({ where: eq(schema.knowledgeBases.id, base.id), with: { notes: true } });
    assert.equal(result?.notes.length, 2);
    const child = await db.query.notes.findFirst({ where: eq(schema.notes.id, note.id), with: { knowledgeBase: true } });
    assert.equal(child?.knowledgeBase.userId, ownerId);
  });

  await t.test("rejects missing required values, blank text, and oversized titles", async () => {
    await expectSqlState(client.query("INSERT INTO knowledge_bases (title) VALUES ('Missing owner')"), "23502");
    await expectSqlState(db.insert(schema.knowledgeBases).values({ userId: " \t\n", title: "Valid" }), "23514");
    await expectSqlState(db.insert(schema.knowledgeBases).values({ userId: ownerId, title: " \t\n" }), "23514");
    await expectSqlState(db.insert(schema.knowledgeBases).values({ userId: ownerId, title: "x".repeat(256) }), "22001");
    await expectSqlState(client.query("INSERT INTO notes (question, answer) VALUES ('Question', 'Answer')"), "23502");
    await expectSqlState(db.insert(schema.notes).values({ knowledgeBaseId: base.id, question: "\n\t", answer: "Answer" }), "23514");
    await expectSqlState(db.insert(schema.notes).values({ knowledgeBaseId: base.id, question: "Question", answer: "\n\t" }), "23514");
  });

  await t.test("rejects notes referencing a nonexistent knowledge base", async () => {
    await expectSqlState(db.insert(schema.notes).values({ knowledgeBaseId: randomUUID(), question: "Question", answer: "Answer" }), "23503");
  });

  await t.test("refreshes updatedAt through Drizzle while retaining createdAt", async () => {
    const [updatedBase] = await db.update(schema.knowledgeBases).set({ title: "Updated title" }).where(eq(schema.knowledgeBases.id, base.id)).returning();
    const [updatedNote] = await db.update(schema.notes).set({ answer: "Updated answer" }).where(eq(schema.notes.id, note.id)).returning();
    assert.ok(updatedBase.updatedAt > oldTimestamp);
    assert.ok(updatedNote.updatedAt > oldTimestamp);
    assert.equal(updatedBase.createdAt.getTime(), base.createdAt.getTime());
    assert.equal(updatedNote.createdAt.getTime(), note.createdAt.getTime());
  });

  await t.test("creates indexes for owner and parent lookups", async () => {
    const { rows } = await client.query<{ indexname: string }>("SELECT indexname FROM pg_indexes WHERE schemaname = 'public'");
    const indexes = rows.map(row => row.indexname);
    assert.ok(indexes.includes("knowledge_bases_user_id_created_at_idx"));
    assert.ok(indexes.includes("notes_knowledge_base_id_created_at_idx"));
  });

  await t.test("cascades deletion to all child notes without affecting another base", async () => {
    await db.delete(schema.knowledgeBases).where(eq(schema.knowledgeBases.id, base.id));
    assert.deepEqual(await db.select().from(schema.notes).where(eq(schema.notes.knowledgeBaseId, base.id)), []);
    const remaining = await db.select().from(schema.notes);
    assert.equal(remaining.length, 1);
    assert.equal(remaining[0].id, otherNote.id);
    assert.equal((await db.select().from(schema.knowledgeBases)).length, 1);
  });
});
