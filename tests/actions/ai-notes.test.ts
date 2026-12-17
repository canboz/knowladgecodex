import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq, sql } from "drizzle-orm";
import ts from "typescript";
import * as schema from "../../src/db/schema";

const requireModule = createRequire(import.meta.url);

test("AI generation action with real PostgreSQL authorization, cooldown and atomic inserts", async t => {
  const client = new PGlite();
  t.after(() => client.close());
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: "./drizzle" });
  let billing: { userId: string; plan: string; features: Record<string, boolean> } | null = null;
  let calls = 0;
  let malformed = false;
  let unavailable = false;
  let duringGeneration: (() => Promise<void>) | undefined;
  const revalidated: string[] = [];
  const loaded = new Map<string, Record<string, unknown>>();
  function load(name: string): unknown {
    if (name === "server-only") return {};
    if (name === "@/db") return { getDb: () => db };
    if (name === "next/cache") return { revalidatePath: (url: string) => revalidated.push(url) };
    if (name === "@/services/billing") return { getCurrentUserBilling: async () => billing };
    if (name === "@/services/ai-notes") return { generateEducationalNotes: async (topic: { title: string; description: string }) => {
      calls++;
      assert.equal(topic.title, "Biology");
      assert.equal(topic.description, "Study cells");
      await duringGeneration?.();
      if (unavailable) return { success: false, message: "AI unavailable" };
      return { success: true, notes: Array.from({ length: malformed ? 19 : 20 }, (_, i) => ({ question: `Question ${i}`, answer: `Answer ${i}` })) };
    } };
    if (!name.startsWith("@/")) return requireModule(name);
    if (name.startsWith("@/schemas/") || name === "@/db/schema") return requireModule(path.resolve("src", name.slice(2)));
    if (loaded.has(name)) return loaded.get(name);
    const exports = {};
    loaded.set(name, exports);
    const filename = path.resolve("src", `${name.slice(2)}.ts`);
    const compiled = ts.transpileModule(readFileSync(filename, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
    runInNewContext(compiled, { exports, require: load }, { filename });
    return exports;
  }
  const { generateNotesWithAi } = load("@/actions/ai-notes") as typeof import("../../src/actions/ai-notes");
  const queries = load("@/db/queries/ai-notes") as typeof import("../../src/db/queries/ai-notes");
  const [base] = await db.insert(schema.knowledgeBases).values({ userId: "owner", title: "Biology", description: "Study cells" }).returning();
  const input = { knowledgeBaseId: base.id };
  const pro = () => { billing = { userId: "owner", plan: "pro", features: { ai_note_generation: true } }; };
  const reset = async () => { await db.delete(schema.aiNoteGeneration); };

  await t.test("denies anonymous, Free, missing feature, forged owner and invalid input before AI", async () => {
    assert.equal((await generateNotesWithAi(input)).success, false);
    billing = { userId: "owner", plan: "free", features: { ai_note_generation: true } };
    assert.equal((await generateNotesWithAi(input)).success, false);
    billing.plan = "pro";
    billing.features.ai_note_generation = false;
    assert.equal((await generateNotesWithAi(input)).success, false);
    pro();
    billing!.userId = "intruder";
    assert.equal((await generateNotesWithAi(input)).success, false);
    pro();
    assert.equal((await generateNotesWithAi({ knowledgeBaseId: "invalid" })).success, false);
    assert.equal((await generateNotesWithAi({ ...input, title: "forged" } as typeof input)).success, false);
    assert.equal(calls, 0);
  });
  await t.test("only one concurrent request generates, saves exactly 20 and refreshes the list", async () => {
    const results = await Promise.all([generateNotesWithAi(input), generateNotesWithAi(input)]);
    assert.equal(results.filter(result => result.success).length, 1);
    assert.equal(calls, 1);
    assert.equal((await db.select().from(schema.notes)).length, 20);
    assert.ok(revalidated.includes(`/knowledge-base/${base.id}`));
    assert.equal((await generateNotesWithAi(input)).success, false);
    assert.equal(calls, 1);
  });
  await t.test("invalid and failed AI responses save nothing and consume the cooldown", async () => {
    await reset();
    malformed = true;
    assert.equal((await generateNotesWithAi(input)).success, false);
    assert.equal((await db.select().from(schema.notes)).length, 20);
    malformed = false;
    assert.equal((await generateNotesWithAi(input)).success, false);
    await reset();
    unavailable = true;
    assert.equal((await generateNotesWithAi(input)).success, false);
    unavailable = false;
  });
  await t.test("revoked Pro access during generation prevents persistence", async () => {
    await reset();
    duringGeneration = async () => { billing!.plan = "free"; };
    assert.equal((await generateNotesWithAi(input)).success, false);
    assert.equal((await db.select().from(schema.notes)).length, 20);
    duringGeneration = undefined;
    pro();
  });
  await t.test("ownership loss during generation prevents persistence", async () => {
    await reset();
    duringGeneration = async () => { await db.update(schema.knowledgeBases).set({ userId: "new_owner" }).where(eq(schema.knowledgeBases.id, base.id)); };
    assert.equal((await generateNotesWithAi(input)).success, false);
    assert.equal((await db.select().from(schema.notes)).length, 20);
    duringGeneration = undefined;
    await db.update(schema.knowledgeBases).set({ userId: "owner" }).where(eq(schema.knowledgeBases.id, base.id));
  });
  await t.test("expired cooldown can be reclaimed; old reservations cannot save", async () => {
    await db.update(schema.aiNoteGeneration).set({ nextAllowedAt: new Date(0) });
    const token = randomUUID();
    assert.equal(await queries.reserveAiGeneration("owner", token), true);
    assert.equal(await queries.insertGeneratedNotes("owner", base.id, randomUUID(), [{ question: "Q", answer: "A" }]), 0);
    assert.equal(await queries.reserveAiGeneration("another_user", randomUUID()), true);
  });
  await t.test("expired reservations cannot save even without a replacement", async () => {
    const token = randomUUID();
    await db.update(schema.aiNoteGeneration).set({ token, nextAllowedAt: new Date(0) }).where(eq(schema.aiNoteGeneration.userId, "owner"));
    assert.equal(await queries.insertGeneratedNotes("owner", base.id, token, [{ question: "Q", answer: "A" }]), 0);
    await db.update(schema.aiNoteGeneration).set({ nextAllowedAt: new Date(Date.now() + 120_000) }).where(eq(schema.aiNoteGeneration.userId, "owner"));
  });
  await t.test("a constraint failure rolls back the whole batch", async () => {
    const [reservation] = await db.select().from(schema.aiNoteGeneration).where(eq(schema.aiNoteGeneration.userId, "owner"));
    await assert.rejects(queries.insertGeneratedNotes("owner", base.id, reservation.token, [
      { question: "Valid?", answer: "Yes" }, { question: "Invalid?", answer: "" },
    ]));
    const count = await db.execute(sql`select count(*)::int as total from notes`);
    assert.equal(count.rows[0].total, 20);
    const [retained] = await db.select().from(schema.aiNoteGeneration).where(eq(schema.aiNoteGeneration.userId, "owner"));
    assert.equal(retained.token, reservation.token);
  });
  await t.test("concurrent saves consume a reservation exactly once", async () => {
    const [reservation] = await db.select().from(schema.aiNoteGeneration).where(eq(schema.aiNoteGeneration.userId, "owner"));
    const saves = await Promise.all([
      queries.insertGeneratedNotes("owner", base.id, reservation.token, [{ question: "Once?", answer: "Yes" }]),
      queries.insertGeneratedNotes("owner", base.id, reservation.token, [{ question: "Again?", answer: "No" }]),
    ]);
    assert.equal(saves.reduce((total, value) => total + value, 0), 1);
    assert.equal(await queries.insertGeneratedNotes("owner", base.id, reservation.token, [{ question: "Replay?", answer: "No" }]), 0);
  });
});
