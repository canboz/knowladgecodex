# Educational AI notes service

The official `openai` SDK is installed and recorded in `package-lock.json`.
`src/services/ai-notes.ts` exports `generateEducationalNotes(input)` for internal
server use. It generates data only: it does not expose an endpoint, enable the UI,
insert notes, or make database changes.

## Configuration

Set these server-only values in `.env.local`, then restart the development server:

```dotenv
OPENAI_API_KEY=your-project-api-key
OPENAI_MODEL=gpt-6.3-astra
```

Create the key in the [OpenAI API dashboard](https://platform.openai.com/api-keys).
Use a model available to your API project that supports the Responses API and
Structured Outputs; the example matches the current official quickstart. The
service requires an explicit model and does not silently fall back to another.
Never prefix the key with `NEXT_PUBLIC_` or commit `.env.local`.

Configuration is validated lazily with Zod, so builds and non-AI pages still work
without a key. Missing/blank configuration returns `NOT_CONFIGURED` without an API call.

## Usage

```ts
import { generateEducationalNotes } from "@/services/ai-notes";

// First authenticate, require the ai_note_generation feature, and verify ownership.
// Fetch the title/description from the owned database record, not client claims.
const result = await generateEducationalNotes({
  title: knowledgeBase.title,
  description: knowledgeBase.description,
});

if (result.success) {
  // Exactly 20 validated { question, answer } pairs; no partial batch is returned.
  const notes = result.notes;
} else {
  // Safe to display result.message. Use code/retryable to decide how to respond.
  // RATE_LIMITED may include a bounded numeric retryAfterSeconds hint.
}
```

This is an internal `server-only` module, not a public Server Action. Future
actions must validate their own payload, call
`requireBillingFeature(BILLING_FEATURES.aiNoteGeneration)`, verify ownership using
the returned user ID, and only then invoke this service. Persistence must retain
the application's ownership and subscription checks. No free/public generation
endpoint is added by this change.

## Validation and failure handling

- Input uses a strict Zod object: title is required (1–255 characters), description
  is optional/nullable (up to 10,000 characters), and unknown fields are rejected.
- `responses.parse()` uses `zodTextFormat(generatedNotesSchema, "educational_notes")`
  with strict JSON Schema. The response must contain exactly 20 notes. Each note
  has only a nonblank question and answer, bounded to the same text limits as manual notes.
- Local validation runs again after SDK parsing. Text is trimmed and duplicate
  questions (ignoring case and repeated whitespace) invalidate the entire batch.
- The prompt treats title/description as topic data, requests relevant educational
  coverage, and asks for accurate, concise, self-contained answers. Schema validation
  guarantees structure and count, not factual correctness.
- A 60-second SDK timeout and 12,000-output-token cap bound requests. Automatic
  retries are disabled so rate limits and timeouts do not trigger hidden extra calls.
- Refusals, incomplete/truncated output, invalid JSON, wrong counts, and malformed
  notes return a safe failure without partial results. Response-level rate limit and
  server errors are handled along with HTTP/SDK exceptions.
- Errors use typed codes: `INVALID_INPUT`, `NOT_CONFIGURED`, `RATE_LIMITED`,
  `TIMEOUT`, `UNAVAILABLE`, `INVALID_RESPONSE`, `REFUSED`, `GENERATION_FAILED`.
- Raw errors, keys, headers, request IDs, input content, and model output are never
  logged or returned on failure. SDK logging is explicitly off. `Retry-After` is
  reduced to a positive numeric delay capped at 3,600 seconds.
- `store: false` disables Responses API response storage; this is not a promise
  about all provider retention policies.

## Testing

```sh
npm run test:ai-notes
```

Tests use the real SDK and Zod parser with a mocked HTTP transport, plus injected
SDK timeout/connection exceptions. No real OpenAI requests or paid calls are made.
Set the environment variables above before testing generation against the API.

References: [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs),
[official SDK timeout and retry options](https://github.com/openai/openai-node#timeouts).
