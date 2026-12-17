import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import OpenAI, { type ClientOptions } from "openai";
import type { GenerateAiNotesInput, AiNotesErrorCode } from "../../src/schemas/ai-notes";

const requireModule = createRequire(import.meta.url);

test("AI notes service uses the official SDK with a mocked HTTP transport", async t => {
  const secret = "sk-private-test-value-never-return";
  const environment: Record<string, string | undefined> = { OPENAI_API_KEY: secret, OPENAI_MODEL: "configured-test-model" };
  const input = { title: "  Photosynthesis  ", description: "  Introductory biology  " };
  const notes = Array.from({ length: 20 }, (_, index) => ({ question: `  Question ${index + 1}?  `, answer: `  Answer ${index + 1}.  ` }));
  const completed = (text: string) => ({
    id: "resp_fixture", object: "response", status: "completed", error: null,
    output: [{ type: "message", id: "msg_fixture", status: "completed", role: "assistant", content: [{ type: "output_text", text, annotations: [] }] }],
  });
  let response: unknown = completed(JSON.stringify({ notes }));
  let httpStatus = 200;
  let headers: Record<string, string> = {};
  let thrownSdkError: Error | undefined;
  let calls = 0;
  let clientOptions: ClientOptions | undefined;
  let requestBody: Record<string, unknown> = {};

  class MockTransportOpenAI extends OpenAI {
    constructor(options: ClientOptions) {
      clientOptions = options;
      super({ ...options, fetch: async (_url, init) => {
        calls++;
        requestBody = JSON.parse(String(init?.body));
        return new Response(JSON.stringify(response), { status: httpStatus, headers: { "content-type": "application/json", ...headers } });
      } });
      if (thrownSdkError) this.responses.parse = () => { throw thrownSdkError; };
    }
  }

  const loaded = new Map<string, Record<string, unknown>>();
  function load(name: string): unknown {
    if (name === "server-only") return {};
    if (name === "openai") return { __esModule: true, default: MockTransportOpenAI };
    if (!name.startsWith("@/")) return requireModule(name);
    if (name.startsWith("@/schemas/")) return requireModule(path.resolve("src", name.slice(2)));
    if (loaded.has(name)) return loaded.get(name);
    const exports: Record<string, unknown> = {};
    loaded.set(name, exports);
    const filename = path.resolve("src", `${name.slice(2)}.ts`);
    const compiled = ts.transpileModule(readFileSync(filename, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    }).outputText;
    runInNewContext(compiled, { exports, require: load, process: { env: environment }, SyntaxError, TypeError }, { filename });
    return exports;
  }
  const { generateEducationalNotes } = load("@/services/ai-notes") as typeof import("../../src/services/ai-notes");

  async function expectFailure(code: AiNotesErrorCode) {
    const result = await generateEducationalNotes(input);
    assert.ok(!result.success && result.code === code, JSON.stringify(result));
    assert.ok(!JSON.stringify(result).includes(secret));
    assert.ok(!("notes" in result));
    return result;
  }

  await t.test("validates input and lazy configuration before any API call", async () => {
    for (const value of [null, {}, { title: " " }, { title: "x".repeat(256) }, { title: "Title", description: "x".repeat(10_001) }, { title: "Title", apiKey: secret }]) {
      const result = await generateEducationalNotes(value as GenerateAiNotesInput);
      assert.ok(!result.success && result.code === "INVALID_INPUT");
    }
    environment.OPENAI_API_KEY = undefined;
    await expectFailure("NOT_CONFIGURED");
    environment.OPENAI_API_KEY = secret;
    environment.OPENAI_MODEL = " ";
    await expectFailure("NOT_CONFIGURED");
    environment.OPENAI_MODEL = "configured-test-model";
    assert.equal(calls, 0);
    assert.equal(clientOptions, undefined);
  });

  await t.test("uses Responses structured output and returns exactly 20 validated, trimmed pairs", async () => {
    const result = await generateEducationalNotes(input);
    assert.ok(result.success, JSON.stringify(result));
    assert.equal(result.notes.length, 20);
    assert.equal(result.notes[0].question, "Question 1?");
    assert.equal(result.notes[0].answer, "Answer 1.");
    assert.equal(requestBody.model, "configured-test-model");
    assert.equal(requestBody.store, false);
    assert.equal(clientOptions?.maxRetries, 0);
    assert.equal(clientOptions?.timeout, 60_000);
    assert.equal(clientOptions?.logLevel, "off");
    const format = (requestBody.text as { format: { strict: boolean; type: string; schema: { properties: { notes: { minItems: number; maxItems: number } } } } }).format;
    assert.equal(format.type, "json_schema");
    assert.equal(format.strict, true);
    assert.equal(format.schema.properties.notes.minItems, 20);
    assert.equal(format.schema.properties.notes.maxItems, 20);
    const topic = JSON.parse((requestBody.input as { content: string }[])[0].content);
    assert.equal(topic.title, "Photosynthesis");
    assert.equal(topic.description, "Introductory biology");
  });

  await t.test("rejects partial, malformed, blank, oversized, duplicate, and unexpected response fields", async () => {
    const invalid = [
      { notes: notes.slice(1) }, { notes: [...notes, notes[0]] }, { notes: [] },
      { notes: notes.map((note, index) => index ? note : { ...note, answer: " " }) },
      { notes: notes.map((note, index) => index ? note : { ...note, question: "x".repeat(10_001) }) },
      { notes: notes.map((note, index) => index ? note : { question: "Missing answer?" }) },
      { notes: notes.map(note => ({ ...note, question: "Duplicate?" })) },
      { notes, privateField: secret },
    ];
    for (const value of invalid) {
      response = completed(JSON.stringify(value));
      await expectFailure("INVALID_RESPONSE");
    }
    response = completed("{not valid JSON");
    await expectFailure("INVALID_RESPONSE");
    response = { ...completed(JSON.stringify({ notes })), status: "incomplete" };
    await expectFailure("INVALID_RESPONSE");
    response = { ...completed(""), output: [] };
    await expectFailure("INVALID_RESPONSE");
  });

  await t.test("handles model refusals without returning upstream refusal text", async () => {
    response = { status: "completed", output: [{ type: "message", content: [{ type: "refusal", refusal: secret }] }] };
    await expectFailure("REFUSED");
  });

  await t.test("sanitizes HTTP errors, classifies rate limits, and forwards only bounded retry hints", async () => {
    response = { error: { message: secret, code: "private_upstream_code" } };
    for (const [status, code] of [[400, "GENERATION_FAILED"], [401, "GENERATION_FAILED"], [403, "GENERATION_FAILED"], [408, "TIMEOUT"], [500, "UNAVAILABLE"], [503, "UNAVAILABLE"]] as const) {
      httpStatus = status;
      await expectFailure(code);
    }
    httpStatus = 429;
    headers = { "retry-after": "90" };
    let result = await expectFailure("RATE_LIMITED");
    assert.equal(result.retryAfterSeconds, 90);
    assert.equal(result.retryable, true);
    headers = { "retry-after": "9999999" };
    result = await expectFailure("RATE_LIMITED");
    assert.equal(result.retryAfterSeconds, 3_600);
    headers = { "retry-after": secret };
    result = await expectFailure("RATE_LIMITED");
    assert.equal(result.retryAfterSeconds, undefined);
    headers = {};
    httpStatus = 200;
  });

  await t.test("handles SDK timeouts, connection failures, and unknown exceptions safely", async () => {
    thrownSdkError = new OpenAI.APIConnectionTimeoutError({ message: secret });
    await expectFailure("TIMEOUT");
    thrownSdkError = new OpenAI.APIConnectionError({ message: secret });
    await expectFailure("UNAVAILABLE");
    thrownSdkError = new Error(secret);
    await expectFailure("GENERATION_FAILED");
    thrownSdkError = undefined;
  });

  await t.test("handles response-level failure codes without returning partial notes", async () => {
    for (const [code, expected] of [["rate_limit_exceeded", "RATE_LIMITED"], ["server_error", "UNAVAILABLE"]] as const) {
      response = { ...completed(JSON.stringify({ notes })), status: "failed", error: { code, message: secret } };
      await expectFailure(expected);
    }
  });
});
