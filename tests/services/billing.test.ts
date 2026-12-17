import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { BILLING_FEATURES } from "../../src/lib/billing/config";

const requireModule = createRequire(import.meta.url);

test("personal billing authorization and SDK subscription reads", async t => {
  let session = { isAuthenticated: false, userId: null as string | null };
  let grants = new Set<string>();
  let failAuth = false;
  let failBilling = false;
  let clientCalls = 0;
  let noteTotal = 0;
  const countedUsers: string[] = [];
  const checks: string[] = [];
  const requestedUsers: string[] = [];
  const subscription = { id: "subscription_fixture", status: "active" };
  let planPages: Array<Array<{ id: string; slug: string; publiclyVisible: boolean; fee: object | null }>> = [];
  const catalogOffsets: number[] = [];
  const exports: Record<string, unknown> = {};
  const filename = path.resolve("src/services/billing.ts");
  const compiled = ts.transpileModule(readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  runInNewContext(compiled, { exports, require: (name: string) => {
    if (name === "server-only") return {};
    if (name === "@/db/queries/notes") return { countNotesForUser: async (userId: string) => { countedUsers.push(userId); return noteTotal; } };
    if (name === "@/lib/billing/config") return requireModule(path.resolve("src/lib/billing/config.ts"));
    if (name === "@clerk/nextjs/server") return {
      auth: async () => {
        if (failAuth) throw new Error("Auth unavailable");
        return { ...session, has: (input: { plan?: string; feature?: string }) => {
          const grant = input.plan ? `plan:${input.plan}` : `feature:${input.feature}`;
          checks.push(grant);
          return grants.has(grant);
        } };
      },
      clerkClient: async () => {
        clientCalls++;
        return { billing: { getPlanList: async ({ payerType, offset }: { payerType: string; offset: number }) => {
          assert.equal(payerType, "user");
          catalogOffsets.push(offset);
          const index = catalogOffsets.length - 1;
          return { data: planPages[index] ?? [], totalCount: planPages.reduce((total, page) => total + page.length, 0) };
        }, getUserBillingSubscription: async (userId: string) => {
          requestedUsers.push(userId);
          if (failBilling) throw new Error("Billing unavailable");
          return subscription;
        } } };
      },
    };
    throw new Error(`Unexpected import: ${name}`);
  } }, { filename });
  const billing = exports as typeof import("../../src/services/billing");

  await t.test("signed-out and pending sessions grant no access or API reads", async () => {
    for (const userId of [null, "pending_user"]) {
      session = { isAuthenticated: false, userId };
      assert.equal(await billing.getCurrentUserBilling(), null);
      assert.equal(await billing.getCurrentUserPlan(), null);
      assert.equal(await billing.hasBillingFeature(BILLING_FEATURES.aiNoteGeneration), false);
      const result = await billing.requireBillingFeature(BILLING_FEATURES.unlimitedNotes);
      assert.ok(!result.success && result.code === "UNAUTHENTICATED");
      assert.equal(await billing.getCurrentUserSubscription(), null);
    }
    assert.equal(clientCalls, 0);
    assert.equal(checks.length, 0);
    session = { isAuthenticated: true, userId: "current_user" };
  });

  await t.test("Free denies paid features and organization grants do not grant personal access", async () => {
    grants = new Set(["plan:user:free", "plan:org:pro", "feature:org:unlimited_notes", "feature:org:ai_note_generation"]);
    assert.equal(await billing.getCurrentUserPlan(), "free");
    assert.equal(await billing.hasBillingFeature(BILLING_FEATURES.unlimitedNotes), false);
    const result = await billing.requireBillingFeature(BILLING_FEATURES.aiNoteGeneration);
    assert.ok(!result.success && result.code === "FEATURE_REQUIRED");
    assert.ok(checks.every(check => check.includes(":user:")));
  });

  await t.test("Pro requires actual features and changes are read on subsequent calls", async () => {
    grants = new Set(["plan:user:pro"]);
    assert.equal(await billing.getCurrentUserPlan(), "pro");
    assert.equal(await billing.hasBillingFeature(BILLING_FEATURES.unlimitedNotes), false);
    grants.add("feature:user:unlimited_notes");
    assert.equal(await billing.hasBillingFeature(BILLING_FEATURES.unlimitedNotes), true);
    assert.equal(await billing.hasBillingFeature(BILLING_FEATURES.aiNoteGeneration), false);
    grants.add("feature:user:ai_note_generation");
    const result = await billing.requireBillingFeature(BILLING_FEATURES.aiNoteGeneration);
    assert.ok(result.success && result.userId === "current_user");
    grants.clear();
    assert.equal(await billing.getCurrentUserPlan(), "unknown");
    assert.equal(await billing.hasBillingFeature(BILLING_FEATURES.aiNoteGeneration), false);
  });

  await t.test("detailed subscription reads derive user identity exclusively from auth", async () => {
    assert.equal(await billing.getCurrentUserSubscription(), subscription);
    assert.deepEqual(requestedUsers, ["current_user"]);
    failBilling = true;
    await assert.rejects(billing.getCurrentUserSubscription(), /Billing unavailable/);
    failBilling = false;
  });

  await t.test("auth outages propagate without falling back to paid access", async () => {
    failAuth = true;
    await assert.rejects(billing.getCurrentUserBilling(), /Auth unavailable/);
    await assert.rejects(billing.requireBillingFeature(BILLING_FEATURES.aiNoteGeneration), /Auth unavailable/);
    failAuth = false;
  });

  await t.test("checkout uses a public monthly Pro ID and paginates the user catalog", async () => {
    planPages = [
      [{ id: "hidden", slug: "pro", publiclyVisible: false, fee: {} }],
      [{ id: "annual_only", slug: "pro", publiclyVisible: true, fee: null }],
      [{ id: "public_monthly_pro", slug: "pro", publiclyVisible: true, fee: {} }],
    ];
    assert.equal(await billing.getProCheckoutPlanId(), "public_monthly_pro");
    assert.deepEqual(catalogOffsets, [0, 1, 2]);
    planPages = [];
    catalogOffsets.length = 0;
    assert.equal(await billing.getProCheckoutPlanId(), null);
  });

  await t.test("account usage blocks Free creation at three, includes restricted notes, and respects feature grants", async () => {
    session = { isAuthenticated: true, userId: "usage_user" };
    grants = new Set(["plan:user:free"]);
    noteTotal = 2;
    let usage = await billing.getNoteUsageForUser("usage_user");
    assert.equal(usage.plan, "free");
    assert.equal(usage.noteCount, 2);
    assert.equal(usage.noteLimit, 3);
    assert.equal(usage.canCreateNote, true);
    assert.equal(usage.canGenerateAiNotes, false);
    for (const total of [3, 7]) {
      noteTotal = total;
      usage = await billing.getNoteUsageForUser("usage_user");
      assert.equal(usage.noteCount, total);
      assert.equal(usage.canCreateNote, false);
    }
    grants = new Set(["plan:user:pro", "feature:user:unlimited_notes", "feature:user:ai_note_generation"]);
    usage = await billing.getNoteUsageForUser("usage_user");
    assert.equal(usage.plan, "pro");
    assert.equal(usage.noteLimit, null);
    assert.equal(usage.canCreateNote, true);
    assert.equal(usage.canGenerateAiNotes, true);
    assert.ok(countedUsers.every(id => id === "usage_user"));
    await assert.rejects(billing.getNoteUsageForUser("another_user"), /Authenticated billing identity required/);
    session = { isAuthenticated: false, userId: null };
    await assert.rejects(billing.getNoteUsageForUser("usage_user"), /Authenticated billing identity required/);
  });
});
