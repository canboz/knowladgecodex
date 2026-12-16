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
import type { CreateKnowledgeBaseInput } from "../../src/schemas/knowledge-base";

const requireModule = createRequire(import.meta.url);

test("Create Knowledge Base action and owner-scoped queries", async (t) => {
  const client = new PGlite();
  t.after(async () => await client.close());
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: "./drizzle" });
  let session: { isAuthenticated: boolean; userId: string | null } = { isAuthenticated: false, userId: null };
  let failDatabase = false;
  const revalidated: string[] = [];
  const loaded = new Map<string, Record<string, unknown>>();

  // Execute the actual server modules with only framework boundaries replaced.
  // Queries use real migrated in-memory PostgreSQL; no Clerk account or Neon writes.
  function load(name: string): Record<string, unknown> {
    if (name === "server-only") return {};
    if (name === "@clerk/nextjs/server") return { auth: async () => session };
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

  const { createKnowledgeBase } = load("@/actions/knowledge-bases") as typeof import("../../src/actions/knowledge-bases");
  const { getKnowledgeBaseDashboard } = load("@/services/knowledge-bases") as typeof import("../../src/services/knowledge-bases");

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
    assert.deepEqual(revalidated, ["/dashboard"]);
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
});
