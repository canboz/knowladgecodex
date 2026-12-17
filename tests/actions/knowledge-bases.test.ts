import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import ts from "typescript";
import * as schema from "../../src/db/schema";
import type { CreateKnowledgeBaseInput, DeleteKnowledgeBaseInput, UpdateKnowledgeBaseInput } from "../../src/schemas/knowledge-base";
import { eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import type { CreateNoteInput, DeleteNoteInput, UpdateNoteInput } from "../../src/schemas/note";

const requireModule = createRequire(import.meta.url);

test("Knowledge Base mutations and owner-scoped queries", async (t) => {
  const client = new PGlite();
  t.after(async () => await client.close());
  // Emulate the Neon HTTP transaction boundary on PGlite's single connection.
  let batchTail: Promise<unknown> = Promise.resolve();
  const db = Object.assign(drizzle(client, { schema }), {
    batch(queries: PromiseLike<unknown>[]) {
      const result = batchTail.then(async () => {
        await client.exec("BEGIN");
        try {
          const results = [];
          for (const query of queries) results.push(await query);
          await client.exec("COMMIT");
          return results;
        } catch (error) {
          await client.exec("ROLLBACK");
          throw error;
        }
      });
      batchTail = result.catch(() => undefined);
      return result;
    },
  });
  await migrate(db, { migrationsFolder: "./drizzle" });
  let session: { isAuthenticated: boolean; userId: string | null } = { isAuthenticated: false, userId: null };
  let failDatabase = false;
  let failAuth = false;
  const billingGrants = new Set<string>(["user:unlimited_notes"]);
  const revalidated: string[] = [];
  const loaded = new Map<string, Record<string, unknown>>();

  // Execute the actual server modules with only framework boundaries replaced.
  // Queries use real migrated in-memory PostgreSQL; no Clerk account or Neon writes.
  function load(name: string): Record<string, unknown> {
    if (name === "server-only") return {};
    if (name === "@clerk/nextjs/server") return { auth: async () => { if (failAuth) throw new Error("private auth failure"); return ({ ...session, has: (input: { plan?: string; feature?: string }) => input.plan === "user:free" || billingGrants.has(input.feature ?? input.plan ?? "") }); } };
    if (name === "next/cache") return { revalidatePath: (url: string) => revalidated.push(url) };
    if (name === "@/db") return { getDb: () => {
      if (failDatabase) throw new Error("postgresql://private:secret@database.example/db");
      return db;
    } };
    if (!name.startsWith("@/")) return requireModule(name);
    if (name.startsWith("@/schemas/") || name === "@/db/schema") {
      return requireModule(path.resolve("src", name.slice(2)));
    }
    if (loaded.has(name)) return loaded.get(name)!;
    const filename = path.resolve("src", `${name.slice(2)}.ts`);
    const exports: Record<string, unknown> = {};
    loaded.set(name, exports);
    const compiled = ts.transpileModule(readFileSync(filename, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    }).outputText;
    runInNewContext(compiled, { exports, require: load }, { filename });
    return exports;
  }

  const { createKnowledgeBase, deleteKnowledgeBase, updateKnowledgeBase } = load("@/actions/knowledge-bases") as typeof import("../../src/actions/knowledge-bases");
  const { getKnowledgeBaseDashboard, getKnowledgeBaseDetailsForUser } = load("@/services/knowledge-bases") as typeof import("../../src/services/knowledge-bases");
  const { createNote, deleteNote, updateNote } = load("@/actions/notes") as typeof import("../../src/actions/notes");

  await t.test("authentication outages return safe errors for every mutation", async () => {
    failAuth = true;
    const id = randomUUID();
    const results = await Promise.all([
      createKnowledgeBase({ title: "Test" }), updateKnowledgeBase({ knowledgeBaseId: id, title: "Test" }),
      deleteKnowledgeBase({ knowledgeBaseId: id }), createNote({ knowledgeBaseId: id, question: "Q", answer: "A" }),
      updateNote({ noteId: id, question: "Q", answer: "A" }), deleteNote({ noteId: id }),
    ]);
    failAuth = false;
    assert.ok(results.every(result => !result.success));
    assert.ok(!JSON.stringify(results).includes("private auth failure"));
    assert.equal(revalidated.length, 0);
  });

  await t.test("Free quota spans bases, serializes competing creates, frees space on deletion, and exempts Pro", async () => {
    billingGrants.clear();
    session = { isAuthenticated: true, userId: "quota_owner" };
    const [first, second, other] = await db.insert(schema.knowledgeBases).values([
      { userId: "quota_owner", title: "First" }, { userId: "quota_owner", title: "Second" },
      { userId: "other_quota_owner", title: "Private" },
    ]).returning();
    await db.insert(schema.notes).values({ knowledgeBaseId: other.id, question: "Other user", answer: "Excluded" });
    const input = { knowledgeBaseId: first.id, question: "Quota?", answer: "Counted" };
    assert.ok((await createNote(input)).success);
    assert.ok((await createNote({ ...input, knowledgeBaseId: second.id })).success);
    const attempts = await Promise.all([createNote(input), createNote({ ...input, knowledgeBaseId: second.id })]);
    assert.equal(attempts.filter(result => result.success).length, 1);
    assert.equal(attempts.filter(result => !result.success && result.code === "NOTE_LIMIT_REACHED").length, 1);
    assert.equal((await getKnowledgeBaseDashboard("quota_owner")).noteCount, 3);
    const beforeRevalidation = revalidated.length;
    const blocked = await createNote(input);
    assert.ok(!blocked.success && blocked.code === "NOTE_LIMIT_REACHED");
    assert.equal(revalidated.length, beforeRevalidation);
    const forbidden = await createNote({ ...input, knowledgeBaseId: other.id });
    assert.ok(!forbidden.success && forbidden.code === "NOT_FOUND");
    const [ownedNote] = await db.select().from(schema.notes).where(eq(schema.notes.knowledgeBaseId, first.id));
    assert.ok((await updateNote({ noteId: ownedNote.id, question: "Still editable?", answer: "Yes" })).success);
    assert.ok((await deleteNote({ noteId: ownedNote.id })).success);
    assert.ok((await createNote(input)).success);
    billingGrants.add("user:unlimited_notes");
    assert.ok((await createNote(input)).success);
    assert.ok((await createNote({ ...input, knowledgeBaseId: second.id })).success);
    assert.equal((await getKnowledgeBaseDashboard("quota_owner")).noteCount, 5);
    billingGrants.clear();
    const downgraded = await createNote(input);
    assert.ok(!downgraded.success && downgraded.code === "NOTE_LIMIT_REACHED");
    assert.equal((await getKnowledgeBaseDashboard("quota_owner")).noteCount, 5);
    for (const base of [first, second, other]) await db.delete(schema.knowledgeBases).where(eq(schema.knowledgeBases.id, base.id));
    billingGrants.add("user:unlimited_notes");
    revalidated.length = 0;
    session = { isAuthenticated: false, userId: null };
  });

  await t.test("downgrade preserves all notes but only the account's oldest three can be read or edited", async () => {
    session = { isAuthenticated: true, userId: "downgrade_owner" };
    const [first, second, other] = await db.insert(schema.knowledgeBases).values([
      { userId: session.userId!, title: "First" }, { userId: session.userId!, title: "Second" },
      { userId: "private_other_user", title: "Private" },
    ]).returning();
    const ids = [1, 2, 3, 4, 5].map(i => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`);
    const timestamp = new Date("2020-01-01T00:00:00Z");
    // Insert in reverse order and tie timestamps to verify deterministic global ordering.
    const saved = await db.insert(schema.notes).values([4, 3, 2, 1, 0].map(i => ({
      id: ids[i], knowledgeBaseId: i % 2 ? second.id : first.id,
      question: `Secret question ${i}`, answer: `Secret answer ${i}`, createdAt: timestamp,
    }))).returning();
    const [otherNote] = await db.insert(schema.notes).values({ knowledgeBaseId: other.id, question: "Other secret", answer: "Other secret", createdAt: new Date("1900-01-01") }).returning();
    assert.equal((await getKnowledgeBaseDetailsForUser(session.userId!, first.id))?.notes.length, 3);
    billingGrants.clear();
    const a = await getKnowledgeBaseDetailsForUser(session.userId!, first.id);
    const b = await getKnowledgeBaseDetailsForUser(session.userId!, second.id);
    assert.ok(a && b);
    assert.deepEqual([...a.notes, ...b.notes].map(note => note.id).sort(), ids.slice(0, 3));
    assert.deepEqual([...a.restrictedNotes, ...b.restrictedNotes].map(note => note.id).sort(), ids.slice(3));
    assert.ok([...a.restrictedNotes, ...b.restrictedNotes].every(note => Object.keys(note).sort().join(",") === "createdAt,id"));
    assert.ok(!JSON.stringify([a, b]).includes("Secret question 3"));
    assert.ok(!JSON.stringify([a, b]).includes("Secret answer 4"));
    // Quiz pages consume exactly this filtered notes payload.
    const quizPayload = [...a.notes, ...b.notes].map(({ id, question, answer }) => ({ id, question, answer }));
    assert.equal(quizPayload.length, 3);
    assert.ok(!JSON.stringify(quizPayload).includes(ids[3]));
    const before = revalidated.length;
    const restrictedEdit = await updateNote({ noteId: ids[3], question: "Forged edit", answer: "No" });
    const missingEdit = await updateNote({ noteId: randomUUID(), question: "Missing", answer: "No" });
    assert.ok(!restrictedEdit.success && restrictedEdit.code === "NOT_FOUND");
    assert.equal(JSON.stringify(restrictedEdit), JSON.stringify(missingEdit));
    assert.equal(revalidated.length, before);
    assert.deepEqual((await db.select().from(schema.notes)).filter(note => ids.includes(note.id)), saved);
    const blocked = await createNote({ knowledgeBaseId: first.id, question: "Blocked", answer: "No" });
    assert.ok(!blocked.success && blocked.code === "NOTE_LIMIT_REACHED");
    billingGrants.add("user:unlimited_notes");
    const restoredA = await getKnowledgeBaseDetailsForUser(session.userId!, first.id);
    const restoredB = await getKnowledgeBaseDetailsForUser(session.userId!, second.id);
    assert.ok(restoredA && restoredB);
    assert.equal(restoredA.notes.length + restoredB.notes.length, 5);
    assert.equal(restoredA.restrictedNotes.length + restoredB.restrictedNotes.length, 0);
    billingGrants.clear();
    const forbiddenDelete = await deleteNote({ noteId: otherNote.id });
    assert.ok(!forbiddenDelete.success && forbiddenDelete.code === "NOT_FOUND");
    const deleted = await deleteNote({ noteId: ids[4] });
    assert.ok(deleted.success && deleted.noteId === ids[4]);
    assert.ok(!JSON.stringify(deleted).includes("Secret"));
    // Removing an accessible note promotes the next oldest, even from another base.
    assert.ok((await deleteNote({ noteId: ids[0] })).success);
    const promoted = await getKnowledgeBaseDetailsForUser(session.userId!, second.id);
    assert.ok(promoted?.notes.some(note => note.id === ids[3]));
    assert.ok((await updateNote({ noteId: ids[3], question: "Now accessible", answer: "Yes" })).success);
    billingGrants.add("user:unlimited_notes");
    assert.equal((await getKnowledgeBaseDetailsForUser(session.userId!, second.id))?.restrictedNotes.length, 0);
    for (const base of [first, second, other]) await db.delete(schema.knowledgeBases).where(eq(schema.knowledgeBases.id, base.id));
    revalidated.length = 0;
    session = { isAuthenticated: false, userId: null };
  });

  await t.test("note deletion authenticates and validates before database access", async () => {
    failDatabase = true;
    for (const userId of [null, "pending_user"]) {
      session = { isAuthenticated: false, userId };
      const result = await deleteNote({ noteId: randomUUID() });
      assert.ok(!result.success && result.code === "UNAUTHENTICATED");
    }
    session = { isAuthenticated: true, userId: "note_deleter" };
    for (const input of [null, {}, { noteId: "invalid" }, { noteId: randomUUID(), userId: "forged" }, { noteId: randomUUID(), knowledgeBaseId: randomUUID() }]) {
      const result = await deleteNote(input as DeleteNoteInput);
      assert.ok(!result.success && result.code === "VALIDATION_ERROR");
    }
    assert.equal(revalidated.length, 0);
    failDatabase = false;
    assert.equal((await db.select().from(schema.notes)).length, 0);
    session = { isAuthenticated: false, userId: null };
  });

  await t.test("note deletion checks parent ownership and updates lists and counts including the last note", async () => {
    session = { isAuthenticated: true, userId: "note_deleter" };
    const [owned, other] = await db.insert(schema.knowledgeBases).values([
      { userId: "note_deleter", title: "Delete fixture" },
      { userId: "another_owner", title: "Private fixture" },
    ]).returning();
    const [note, sibling, privateNote] = await db.insert(schema.notes).values([
      { knowledgeBaseId: owned.id, question: "Delete?", answer: "Yes" },
      { knowledgeBaseId: owned.id, question: "Last note?", answer: "Yes" },
      { knowledgeBaseId: other.id, question: "Private?", answer: "Yes" },
    ]).returning();
    const before = await db.select().from(schema.notes);
    const forbidden = await deleteNote({ noteId: privateNote.id });
    const missing = await deleteNote({ noteId: randomUUID() });
    assert.ok(!forbidden.success && forbidden.code === "NOT_FOUND");
    assert.equal(JSON.stringify(forbidden), JSON.stringify(missing));
    assert.deepEqual(await db.select().from(schema.notes), before);
    assert.equal(revalidated.length, 0);
    failDatabase = true;
    const failed = await deleteNote({ noteId: note.id });
    failDatabase = false;
    assert.ok(!failed.success && failed.code === "DELETE_FAILED");
    assert.ok(!JSON.stringify(failed).includes("secret"));
    assert.deepEqual(await db.select().from(schema.notes), before);
    assert.equal(revalidated.length, 0);
    const result = await deleteNote({ noteId: note.id });
    assert.ok(result.success && result.noteId === note.id);
    assert.deepEqual(await db.select().from(schema.notes), [sibling, privateNote]);
    assert.deepEqual(revalidated, [`/knowledge-base/${owned.id}`, "/knowledge-base/[id]", "/knowledge-base/[id]/quiz", "/dashboard", "/quiz", "/pricing", "/billing"]);
    const dashboard = await getKnowledgeBaseDashboard("note_deleter");
    assert.equal(dashboard.noteCount, 1);
    assert.equal(dashboard.knowledgeBases[0].noteCount, 1);
    assert.equal((await getKnowledgeBaseDetailsForUser("note_deleter", owned.id))?.notes.length, 1);
    const repeated = await deleteNote({ noteId: note.id });
    assert.ok(!repeated.success && repeated.code === "NOT_FOUND");
    assert.equal(revalidated.length, 7);
    assert.ok((await deleteNote({ noteId: sibling.id })).success);
    const empty = await getKnowledgeBaseDetailsForUser("note_deleter", owned.id);
    assert.ok(empty);
    assert.equal(empty.notes.length, 0);
    const emptyDashboard = await getKnowledgeBaseDashboard("note_deleter");
    assert.equal(emptyDashboard.noteCount, 0);
    assert.equal(emptyDashboard.populatedBaseCount, 0);
    assert.equal(emptyDashboard.emptyBaseCount, 1);
    assert.deepEqual(await db.select().from(schema.notes), [privateNote]);
    await db.delete(schema.knowledgeBases).where(eq(schema.knowledgeBases.id, owned.id));
    await db.delete(schema.knowledgeBases).where(eq(schema.knowledgeBases.id, other.id));
    revalidated.length = 0;
    session = { isAuthenticated: false, userId: null };
  });

  await t.test("note edits authenticate and validate before database access", async () => {
    failDatabase = true;
    const input = { noteId: randomUUID(), question: "Question?", answer: "Answer" };
    for (const userId of [null, "pending_user"]) {
      session = { isAuthenticated: false, userId };
      const result = await updateNote(input);
      assert.ok(!result.success && result.code === "UNAUTHENTICATED");
    }
    session = { isAuthenticated: true, userId: "note_editor" };
    for (const value of [null, {}, { ...input, noteId: "invalid" }, { ...input, question: " \n\t" }, { ...input, answer: " " }, { ...input, question: "x".repeat(10_001) }, { ...input, answer: "x".repeat(50_001) }, { ...input, userId: "forged" }, { ...input, knowledgeBaseId: randomUUID() }]) {
      const result = await updateNote(value as UpdateNoteInput);
      assert.ok(!result.success && result.code === "VALIDATION_ERROR");
    }
    const invalid = await updateNote({ ...input, question: " " });
    assert.ok(!invalid.success && invalid.fieldErrors?.question?.length);
    assert.equal(revalidated.length, 0);
    failDatabase = false;
    session = { isAuthenticated: false, userId: null };
  });

  await t.test("note edits enforce parent ownership, preserve identity, and refresh the owning page", async () => {
    session = { isAuthenticated: true, userId: "note_editor" };
    const [owned, other] = await db.insert(schema.knowledgeBases).values([
      { userId: "note_editor", title: "Editable" },
      { userId: "someone_else", title: "Private" },
    ]).returning();
    const [note, otherNote] = await db.insert(schema.notes).values([
      { knowledgeBaseId: owned.id, question: "Original?", answer: "Original", updatedAt: new Date("2020-01-01") },
      { knowledgeBaseId: other.id, question: "Private?", answer: "Private" },
    ]).returning();
    const input = { noteId: note.id, question: "  Updated?  ", answer: "  Updated\nanswer  " };
    const forbidden = await updateNote({ ...input, noteId: otherNote.id });
    const missing = await updateNote({ ...input, noteId: randomUUID() });
    assert.ok(!forbidden.success && forbidden.code === "NOT_FOUND");
    assert.equal(JSON.stringify(forbidden), JSON.stringify(missing));
    assert.deepEqual(await db.select().from(schema.notes).where(eq(schema.notes.id, otherNote.id)), [otherNote]);
    assert.equal(revalidated.length, 0);
    const result = await updateNote(input);
    assert.ok(result.success && result.noteId === note.id);
    const [saved] = await db.select().from(schema.notes).where(eq(schema.notes.id, note.id));
    assert.equal(saved.question, "Updated?");
    assert.equal(saved.answer, "Updated\nanswer");
    assert.equal(saved.knowledgeBaseId, note.knowledgeBaseId);
    assert.equal(saved.createdAt.getTime(), note.createdAt.getTime());
    assert.ok(saved.updatedAt > note.updatedAt);
    assert.equal((await getKnowledgeBaseDetailsForUser("note_editor", owned.id))?.notes[0].answer, saved.answer);
    assert.deepEqual(revalidated, [`/knowledge-base/${owned.id}`, `/knowledge-base/${owned.id}/quiz`]);
    failDatabase = true;
    const failed = await updateNote({ ...input, answer: "Should not persist" });
    failDatabase = false;
    assert.ok(!failed.success && failed.code === "UPDATE_FAILED");
    assert.ok(!JSON.stringify(failed).includes("secret"));
    assert.deepEqual(await db.select().from(schema.notes).where(eq(schema.notes.id, note.id)), [saved]);
    assert.equal(revalidated.length, 2);
    await db.delete(schema.knowledgeBases).where(eq(schema.knowledgeBases.id, owned.id));
    const deleted = await updateNote(input);
    assert.ok(!deleted.success && deleted.code === "NOT_FOUND");
    await db.delete(schema.knowledgeBases).where(eq(schema.knowledgeBases.id, other.id));
    revalidated.length = 0;
    session = { isAuthenticated: false, userId: null };
  });

  await t.test("note creation authenticates and validates before database access", async () => {
    failDatabase = true;
    const input = { knowledgeBaseId: randomUUID(), question: "Question?", answer: "Answer" };
    for (const userId of [null, "user_pending"]) {
      session = { isAuthenticated: false, userId };
      const result = await createNote(input);
      assert.ok(!result.success && result.code === "UNAUTHENTICATED");
    }
    session = { isAuthenticated: true, userId: "user_authenticated_owner" };
    for (const value of [null, {}, { ...input, knowledgeBaseId: "invalid" }, { ...input, question: " \n\t" }, { ...input, answer: " " }, { ...input, question: "x".repeat(10_001) }, { ...input, answer: "x".repeat(50_001) }, { ...input, userId: "forged" }]) {
      const result = await createNote(value as CreateNoteInput);
      assert.ok(!result.success && result.code === "VALIDATION_ERROR");
    }
    assert.equal(revalidated.length, 0);
    failDatabase = false;
    session = { isAuthenticated: false, userId: null };
  });

  await t.test("notes require ownership, insert trimmed content, refresh lists, and hide database errors", async () => {
    session = { isAuthenticated: true, userId: "note_owner" };
    const [owned, other] = await db.insert(schema.knowledgeBases).values([
      { userId: "note_owner", title: "Note fixture" },
      { userId: "another_owner", title: "Private fixture" },
    ]).returning();
    const input = { knowledgeBaseId: owned.id, question: "  Question?  ", answer: "  Answer\nsecond line  " };
    const forbidden = await createNote({ ...input, knowledgeBaseId: other.id });
    const missing = await createNote({ ...input, knowledgeBaseId: randomUUID() });
    assert.ok(!forbidden.success && forbidden.code === "NOT_FOUND");
    assert.equal(JSON.stringify(forbidden), JSON.stringify(missing));
    assert.equal((await db.select().from(schema.notes)).length, 0);
    assert.equal(revalidated.length, 0);
    const result = await createNote(input);
    assert.ok(result.success);
    const [saved] = await db.select().from(schema.notes);
    assert.equal(saved.id, result.noteId);
    assert.equal(saved.knowledgeBaseId, owned.id);
    assert.equal(saved.question, "Question?");
    assert.equal(saved.answer, "Answer\nsecond line");
    assert.equal((await getKnowledgeBaseDetailsForUser("note_owner", owned.id))?.notes[0].id, saved.id);
    assert.equal((await getKnowledgeBaseDashboard("note_owner")).noteCount, 1);
    assert.deepEqual(revalidated, [`/knowledge-base/${owned.id}`, `/knowledge-base/${owned.id}/quiz`, "/dashboard", "/quiz", "/pricing", "/billing"]);
    failDatabase = true;
    const failed = await createNote(input);
    failDatabase = false;
    assert.ok(!failed.success && failed.code === "CREATE_FAILED");
    assert.ok(!JSON.stringify(failed).includes("secret"));
    assert.equal(revalidated.length, 6);
    await db.delete(schema.knowledgeBases).where(eq(schema.knowledgeBases.id, owned.id));
    await db.delete(schema.knowledgeBases).where(eq(schema.knowledgeBases.id, other.id));
    revalidated.length = 0;
    session = { isAuthenticated: false, userId: null };
  });

  await t.test("rejects signed-out and pending sessions without writing", async () => {
    const signedOut = await createKnowledgeBase({ title: "Unauthorized" });
    assert.ok(!signedOut.success && signedOut.code === "UNAUTHENTICATED");
    session = { isAuthenticated: false, userId: "user_pending" };
    const pending = await createKnowledgeBase({ title: "Pending session" });
    assert.ok(!pending.success && pending.code === "UNAUTHENTICATED");
    assert.equal((await db.select().from(schema.knowledgeBases)).length, 0);
    assert.equal(revalidated.length, 0);
    session = { isAuthenticated: true, userId: "user_authenticated_owner" };
  });

  await t.test("validates runtime payloads and rejects forged owner fields", async () => {
    const invalid = [null, {}, { title: " \n\t " }, { title: "x".repeat(256) }, { title: "Title", description: "x".repeat(10_001) }, { title: "Title", userId: "user_victim" }];
    for (const input of invalid) {
      const result = await createKnowledgeBase(input as CreateKnowledgeBaseInput);
      assert.ok(!result.success && result.code === "VALIDATION_ERROR");
    }
    const result = await createKnowledgeBase({ title: " " });
    assert.ok(!result.success && result.fieldErrors?.title?.length);
    assert.equal((await db.select().from(schema.knowledgeBases)).length, 0);
    assert.equal(revalidated.length, 0);
  });

  await t.test("creates trimmed records owned by the Clerk session and refreshes the dashboard", async () => {
    const result = await createKnowledgeBase({ title: "  My learning notes  ", description: "  Things worth keeping  " });
    assert.equal(result.success, true);
    const [saved] = await db.select().from(schema.knowledgeBases);
    assert.equal(saved.userId, session.userId);
    assert.equal(saved.title, "My learning notes");
    assert.equal(saved.description, "Things worth keeping");
    assert.ok(result.success && result.knowledgeBaseId === saved.id);
    assert.deepEqual(revalidated, ["/dashboard", "/quiz"]);
    await createKnowledgeBase({ title: "No description", description: "   " });
    const rows = await db.select().from(schema.knowledgeBases);
    assert.equal(rows.find(row => row.title === "No description")?.description, null);
  });

  await t.test("dashboard list and note totals exclude other owners", async () => {
    const [other] = await db.insert(schema.knowledgeBases).values({ userId: "user_other_owner", title: "Private to someone else" }).returning();
    const [owned] = await db.select().from(schema.knowledgeBases);
    await db.insert(schema.notes).values([
      { knowledgeBaseId: owned.id, question: "Mine?", answer: "Yes" },
      { knowledgeBaseId: owned.id, question: "Another of mine?", answer: "Yes" },
      { knowledgeBaseId: other.id, question: "Theirs?", answer: "Yes" },
    ]);
    const dashboard = await getKnowledgeBaseDashboard(session.userId!);
    assert.equal(dashboard.knowledgeBases.length, 2);
    assert.ok(!dashboard.knowledgeBases.some(base => base.id === other.id));
    assert.equal(dashboard.noteCount, 2);
    assert.equal(dashboard.knowledgeBases.find(base => base.id === owned.id)?.noteCount, 2);
    assert.equal(dashboard.knowledgeBases.find(base => base.title === "No description")?.noteCount, 0);
    assert.equal(dashboard.populatedBaseCount, 1);
    assert.equal(dashboard.emptyBaseCount, 1);
    assert.equal(new Set(dashboard.knowledgeBases.map(base => base.id)).size, 2);
    assert.ok(dashboard.knowledgeBases[0].createdAt >= dashboard.knowledgeBases[1].createdAt);
    const empty = await getKnowledgeBaseDashboard("user_with_no_bases");
    assert.equal(empty.knowledgeBases.length, 0);
    assert.equal(empty.noteCount, 0);
    assert.equal(empty.populatedBaseCount, 0);
    assert.equal(empty.emptyBaseCount, 0);
  });

  await t.test("returns safe retryable errors without leaking database credentials", async () => {
    failDatabase = true;
    const invalidationsBefore = revalidated.length;
    const result = await createKnowledgeBase({ title: "Database unavailable" });
    assert.ok(!result.success && result.code === "CREATE_FAILED");
    assert.ok(!JSON.stringify(result).includes("secret"));
    assert.equal(revalidated.length, invalidationsBefore);
    failDatabase = false;
  });

  await t.test("edit rejects signed-out and pending sessions before database access", async () => {
    const original = session;
    failDatabase = true;
    for (const userId of [null, "user_pending"]) {
      session = { isAuthenticated: false, userId };
      const result = await updateKnowledgeBase({ knowledgeBaseId: randomUUID(), title: "Unauthorized edit" });
      assert.ok(!result.success && result.code === "UNAUTHENTICATED");
    }
    session = original;
    failDatabase = false;
  });

  await t.test("edit validates UUIDs and fields and rejects injected ownership", async () => {
    const invalidationsBefore = revalidated.length;
    const before = await db.select().from(schema.knowledgeBases);
    for (const input of [null, {}, { knowledgeBaseId: "invalid", title: "Title" },
      { knowledgeBaseId: randomUUID(), title: " \n\t" },
      { knowledgeBaseId: randomUUID(), title: "x".repeat(256) },
      { knowledgeBaseId: randomUUID(), title: "Title", description: "x".repeat(10_001) },
      { knowledgeBaseId: randomUUID(), title: "Title", userId: "user_other_owner" }]) {
      const result = await updateKnowledgeBase(input as UpdateKnowledgeBaseInput);
      assert.ok(!result.success && result.code === "VALIDATION_ERROR");
    }
    assert.deepEqual(await db.select().from(schema.knowledgeBases), before);
    assert.equal(revalidated.length, invalidationsBefore);
  });

  await t.test("edit cannot change another owner's base and does not reveal its existence", async () => {
    const [other] = await db.select().from(schema.knowledgeBases).where(eq(schema.knowledgeBases.userId, "user_other_owner"));
    const invalidationsBefore = revalidated.length;
    const forbidden = await updateKnowledgeBase({ knowledgeBaseId: other.id, title: "Attempted takeover" });
    const missing = await updateKnowledgeBase({ knowledgeBaseId: randomUUID(), title: "Missing base" });
    assert.ok(!forbidden.success && forbidden.code === "NOT_FOUND");
    assert.equal(JSON.stringify(forbidden), JSON.stringify(missing));
    const [unchanged] = await db.select().from(schema.knowledgeBases).where(eq(schema.knowledgeBases.id, other.id));
    assert.deepEqual(unchanged, other);
    assert.equal(revalidated.length, invalidationsBefore);
  });

  await t.test("edit updates owned fields and timestamp, preserves notes, and invalidates both pages", async () => {
    const oldTimestamp = new Date("2020-01-01T00:00:00Z");
    const [base] = await db.insert(schema.knowledgeBases).values({ userId: session.userId!, title: "Original", description: "Original description", updatedAt: oldTimestamp }).returning();
    const [note] = await db.insert(schema.notes).values({ knowledgeBaseId: base.id, question: "Keep this?", answer: "Yes." }).returning();
    const invalidationsBefore = revalidated.length;
    const result = await updateKnowledgeBase({ knowledgeBaseId: base.id, title: "  Updated title  ", description: "  Updated description  " });
    assert.ok(result.success && result.knowledgeBaseId === base.id);
    const [updated] = await db.select().from(schema.knowledgeBases).where(eq(schema.knowledgeBases.id, base.id));
    assert.equal(updated.title, "Updated title");
    assert.equal(updated.description, "Updated description");
    assert.equal(updated.userId, base.userId);
    assert.equal(updated.createdAt.getTime(), base.createdAt.getTime());
    assert.ok(updated.updatedAt > oldTimestamp);
    assert.deepEqual(await db.select().from(schema.notes).where(eq(schema.notes.id, note.id)), [note]);
    assert.deepEqual(revalidated.slice(invalidationsBefore), ["/dashboard", "/quiz", `/knowledge-base/${base.id}`, `/knowledge-base/${base.id}/quiz`]);
    await updateKnowledgeBase({ knowledgeBaseId: base.id, title: "Updated title", description: "   " });
    const [cleared] = await db.select().from(schema.knowledgeBases).where(eq(schema.knowledgeBases.id, base.id));
    assert.equal(cleared.description, null);
  });

  await t.test("edit database failures return safe errors and do not invalidate pages", async () => {
    const [base] = await db.select().from(schema.knowledgeBases);
    const invalidationsBefore = revalidated.length;
    failDatabase = true;
    const result = await updateKnowledgeBase({ knowledgeBaseId: base.id, title: "Retry later" });
    assert.ok(!result.success && result.code === "UPDATE_FAILED");
    assert.ok(!JSON.stringify(result).includes("secret"));
    assert.equal(revalidated.length, invalidationsBefore);
    failDatabase = false;
  });

  await t.test("delete rejects signed-out and pending sessions before database access", async () => {
    const original = session;
    const invalidationsBefore = revalidated.length;
    failDatabase = true;
    for (const userId of [null, "user_pending"]) {
      session = { isAuthenticated: false, userId };
      const result = await deleteKnowledgeBase({ knowledgeBaseId: randomUUID() });
      assert.ok(!result.success && result.code === "UNAUTHENTICATED");
    }
    session = original;
    failDatabase = false;
    assert.equal(revalidated.length, invalidationsBefore);
  });

  await t.test("delete validates the target and rejects caller-supplied owners", async () => {
    const before = await db.select().from(schema.knowledgeBases);
    const notesBefore = await db.select().from(schema.notes);
    const invalidationsBefore = revalidated.length;
    for (const input of [null, {}, { knowledgeBaseId: "not-a-uuid" }, { knowledgeBaseId: randomUUID(), userId: "user_other_owner" }]) {
      const result = await deleteKnowledgeBase(input as DeleteKnowledgeBaseInput);
      assert.ok(!result.success && result.code === "VALIDATION_ERROR");
    }
    assert.deepEqual(await db.select().from(schema.knowledgeBases), before);
    assert.deepEqual(await db.select().from(schema.notes), notesBefore);
    assert.equal(revalidated.length, invalidationsBefore);
  });

  await t.test("delete preserves another owner's base and notes without revealing existence", async () => {
    const [other] = await db.select().from(schema.knowledgeBases).where(eq(schema.knowledgeBases.userId, "user_other_owner"));
    const notesBefore = await db.select().from(schema.notes).where(eq(schema.notes.knowledgeBaseId, other.id));
    const invalidationsBefore = revalidated.length;
    const forbidden = await deleteKnowledgeBase({ knowledgeBaseId: other.id });
    const missing = await deleteKnowledgeBase({ knowledgeBaseId: randomUUID() });
    assert.ok(!forbidden.success && forbidden.code === "NOT_FOUND");
    assert.equal(JSON.stringify(forbidden), JSON.stringify(missing));
    assert.deepEqual(await db.select().from(schema.knowledgeBases).where(eq(schema.knowledgeBases.id, other.id)), [other]);
    assert.deepEqual(await db.select().from(schema.notes).where(eq(schema.notes.knowledgeBaseId, other.id)), notesBefore);
    assert.equal(revalidated.length, invalidationsBefore);
  });

  await t.test("delete cascades to owned notes, retains other records, and refreshes totals", async () => {
    const [base] = await db.insert(schema.knowledgeBases).values({ userId: session.userId!, title: "Delete this base" }).returning();
    await db.insert(schema.notes).values([
      { knowledgeBaseId: base.id, question: "First note?", answer: "Delete with parent." },
      { knowledgeBaseId: base.id, question: "Second note?", answer: "Delete with parent." },
    ]);
    const otherBases = (await db.select().from(schema.knowledgeBases)).filter(row => row.id !== base.id);
    const otherNotes = (await db.select().from(schema.notes)).filter(row => row.knowledgeBaseId !== base.id);
    const before = await getKnowledgeBaseDashboard(session.userId!);
    const invalidationsBefore = revalidated.length;
    const result = await deleteKnowledgeBase({ knowledgeBaseId: base.id });
    assert.ok(result.success && result.knowledgeBaseId === base.id);
    assert.deepEqual(await db.select().from(schema.knowledgeBases), otherBases);
    assert.deepEqual(await db.select().from(schema.notes), otherNotes);
    const after = await getKnowledgeBaseDashboard(session.userId!);
    assert.equal(after.knowledgeBases.length, before.knowledgeBases.length - 1);
    assert.equal(after.noteCount, before.noteCount - 2);
    assert.equal(after.populatedBaseCount, before.populatedBaseCount - 1);
    assert.deepEqual(revalidated.slice(invalidationsBefore), ["/dashboard", "/quiz", `/knowledge-base/${base.id}`, "/billing", "/pricing", "/knowledge-base/[id]", "/knowledge-base/[id]/quiz"]);
    const again = await deleteKnowledgeBase({ knowledgeBaseId: base.id });
    assert.ok(!again.success && again.code === "NOT_FOUND");
    assert.equal(revalidated.length, invalidationsBefore + 7);
  });

  await t.test("delete supports bases with no notes", async () => {
    const [base] = await db.insert(schema.knowledgeBases).values({ userId: session.userId!, title: "Empty base" }).returning();
    const result = await deleteKnowledgeBase({ knowledgeBaseId: base.id });
    assert.equal(result.success, true);
    assert.deepEqual(await db.select().from(schema.knowledgeBases).where(eq(schema.knowledgeBases.id, base.id)), []);
  });

  await t.test("delete database failures preserve records and return a safe retryable error", async () => {
    const [base] = await db.select().from(schema.knowledgeBases).where(eq(schema.knowledgeBases.userId, session.userId!));
    const notesBefore = await db.select().from(schema.notes);
    const invalidationsBefore = revalidated.length;
    failDatabase = true;
    const result = await deleteKnowledgeBase({ knowledgeBaseId: base.id });
    failDatabase = false;
    assert.ok(!result.success && result.code === "DELETE_FAILED");
    assert.ok(!JSON.stringify(result).includes("secret"));
    assert.deepEqual(await db.select().from(schema.knowledgeBases).where(eq(schema.knowledgeBases.id, base.id)), [base]);
    assert.deepEqual(await db.select().from(schema.notes), notesBefore);
    assert.equal(revalidated.length, invalidationsBefore);
  });

  await t.test("details reject invalid IDs before database access", async () => {
    failDatabase = true;
    for (const id of ["", "invalid", "1 OR 1=1", "00000000-0000-0000-0000-not-a-uuid"]) {
      assert.equal(await getKnowledgeBaseDetailsForUser(session.userId!, id), null);
    }
    failDatabase = false;
  });

  await t.test("details return no resource or notes for missing or other-owner IDs", async () => {
    const [other] = await db.select().from(schema.knowledgeBases).where(eq(schema.knowledgeBases.userId, "user_other_owner"));
    assert.equal(await getKnowledgeBaseDetailsForUser(session.userId!, other.id), null);
    assert.equal(await getKnowledgeBaseDetailsForUser(session.userId!, randomUUID()), null);
  });

  await t.test("details return the owned base and only its notes in newest-first order", async () => {
    const [base] = await db.insert(schema.knowledgeBases).values({ userId: session.userId!, title: "Details fixture", description: "Owner-only notes" }).returning();
    const inserted = await db.insert(schema.notes).values([
      { knowledgeBaseId: base.id, question: "Older question", answer: "Older answer", createdAt: new Date("2025-01-01T00:00:00Z") },
      { knowledgeBaseId: base.id, question: "Newer question", answer: "Newer answer", createdAt: new Date("2026-01-01T00:00:00Z") },
    ]).returning();
    const details = await getKnowledgeBaseDetailsForUser(session.userId!, base.id);
    assert.ok(details);
    assert.equal(details.id, base.id);
    assert.equal(details.title, base.title);
    assert.equal(details.description, base.description);
    assert.equal(details.notes.length, 2);
    assert.deepEqual(details.notes.map(note => note.id), [inserted[1].id, inserted[0].id]);
    assert.ok(details.notes.every(note => note.knowledgeBaseId === base.id));
    assert.equal(details.notes[0].question, "Newer question");
    assert.equal(details.notes[0].answer, "Newer answer");
    assert.equal(details.createdAt.getTime(), base.createdAt.getTime());
    assert.ok(!("userId" in details));
  });

  await t.test("details support empty bases and return not-found after deletion", async () => {
    const [base] = await db.insert(schema.knowledgeBases).values({ userId: session.userId!, title: "Empty details" }).returning();
    const details = await getKnowledgeBaseDetailsForUser(session.userId!, base.id);
    assert.ok(details);
    assert.deepEqual(details.notes, []);
    assert.equal(details.description, null);
    await deleteKnowledgeBase({ knowledgeBaseId: base.id });
    assert.equal(await getKnowledgeBaseDetailsForUser(session.userId!, base.id), null);
  });
});
