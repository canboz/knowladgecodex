# Playwright MCP browser test report

## Fix verification (17 December 2026, follow-up)

- ISSUE-1 cause identified in server logs: Clerk reported `token-iat-in-the-future`; local time was six seconds behind the token issuer, exceeding its default five-second tolerance. Windows Time reported unsynchronized / Local CMOS Clock. `w32tm /resync` returned Access denied; the user reported a manual sync, but subsequent logs still showed the six-second difference. Added a bounded 10-second allowance **only when NODE_ENV is development**. Production keeps Clerk's default verification settings. System time synchronization should still be repaired on this PC.
- Both checkout entry points now return to `/billing/complete`. This page awaits `session.getToken({ skipCache: true })`, then performs a full navigation to server-rendered `/billing`, clearing prefetched pre-checkout UI. Refresh failures offer retry; signed-out visitors go to sign-in. No plan or feature permissions are granted on the client.
- Repeated actual development checkout with the original Free test account: payment succeeded. Session refresh alone did not fix the clock error; after the development clock allowance, freshly minted token → billing showing Pro → knowledge-base creation succeeded without re-login. The regression collection was deleted afterward. Both dedicated accounts now have development Pro subscriptions; no real payment was made.
- ISSUE-2 fixed and verified with the local flag temporarily disabled: “Pro subscriptions are not available yet.” appeared, no contradictory checkout promise appeared, and no Subscribe button was mounted. Restored local billing to enabled afterward.
- ISSUE-3 fixed in application presentation: Clerk's duplicate feature lists are hidden via its supported `pricingTableCardFeaturesList` appearance element. The application's human-readable comparison remains visible; Clerk continues managing prices, active-plan indicators, and checkout. Catalog slugs and permission checks are unchanged. CLI discovery exposed no supported feature-label editing endpoint; the external catalog names were not changed.
- Playwright confirmed no visible `unlimited_notes` / `ai_note_generation` text and that readable Unlimited notes / AI benefits remain.
- TypeScript checking, ESLint, and all eight existing billing tests passed during follow-up. No production checkout was exercised.
- Follow-up screenshots: [disabled pricing fixed](fixed-pricing-disabled.png), [readable pricing benefits](fixed-pricing-benefits.png), [creation after session refresh](fixed-post-checkout-create.png).

Date: 17 December 2026, approximately 19:29–19:44 Europe/Istanbul.

## Environment and MCP verification

- App: Next.js 16.5.1, React 19.3.1, TypeScript; development server at http://localhost:3000.
- The existing server was already running for this workspace (PID 13676). Starting another server selected 3001 but Next.js rejected the duplicate instance. Testing used the verified existing server; it remains running.
- Codex user configuration at `C:/Users/cnboz/.codex/config.toml` already contained the working configuration below. No MCP configuration edit was necessary.

```toml
[mcp_servers.playwright]
command = "npx"
args = ["@playwright/mcp@latest"]
```

- Verified actual MCP browser navigation, snapshots, form filling, clicks, isolated contexts, JavaScript assertions, resizing, and screenshot capture. All browser testing used Playwright MCP.
- Configuration matches Microsoft's documented setup: https://github.com/microsoft/playwright-mcp. Using `latest` means subsequent launches can resolve a different package version; the exact resolved server/browser version was not recorded.
- Clerk publishable/secret keys were checked for development prefixes without exposing their values. Clerk CLI 4.8.0 health check confirmed the linked Development instance. No production instance is configured.
- User completed Clerk development billing setup during this session. Added `CLERK_BILLING_ENABLED=true` to ignored `.env.local`; Next.js reloaded it. Pro checkout explicitly displayed Development mode and Clerk Development Gateway; payment used the built-in **Pay with test card** option (Visa ending 4242), not a live card.
- AI used the existing server-side OpenAI configuration and model `gpt-6.3-astra`; one real generation request was made. AI output was not mocked.

## Dedicated accounts and data

| Purpose | Test email | Context |
| --- | --- | --- |
| Free | knowledge.qa.20261217+clerk_test@example.com | knowledge-qa-20261217 |
| Pro | knowledge.qa.pro.20261217+clerk_test@example.com | knowledge-public-qa |

Both were new dedicated accounts created through the sign-up UI. Reserved Clerk test emails used the documented development verification code. Passwords and tokens are intentionally excluded from this report.

Created collections:

- `QA 20261217 Science`, renamed to `QA 20261217 Science edited` — `90dc0280-5857-4129-b023-3cad918beb53`.
- `QA 20261217 Second base` — `91c782ff-2650-4170-a479-83ce72ddab64`.
- `QA 20261217 Pro Science` — `92d3bc60-4fad-456c-b333-a817f9089661`.

All three collections and their associated notes were deleted through the UI at the end. Both accounts subsequently showed zero knowledge bases and zero notes. Both sessions were signed out. Test accounts remain in Clerk; the Pro account retains its development test subscription for later retesting. No existing user data was intentionally edited. A temporary testing-token file and temporary server-start logs were removed.

## Results by flow

| Flow | Result | Browser evidence / scope |
| --- | --- | --- |
| Landing page | Pass | Hero, feature descriptions, learning steps, plan CTA, footer rendered; no app console errors on the initial page. |
| Navigation | Pass | How-it-works anchor reached `/#how-it-works`; pricing links opened `/pricing`; collection links opened details; mobile public menu and workspace drawer opened; Billing drawer link navigated and closed the drawer. |
| Sign-up | Pass with test setup | Both accounts reached dashboard after email verification using Clerk's supported testing-token mechanism. Initial attempt without a token stalled at bot protection; see ENV-1. |
| Sign-in | Pass | Both accounts completed the email/password UI flow and reached dashboard. Nonexistent initial account attempt displayed “Couldn't find your account.” |
| Create knowledge base | Pass | Blank title displayed “Enter a title.” Valid title/description persisted and updated dashboard count. Pro creation passed after session recovery. |
| Edit knowledge base | Pass | Title and description changed; renamed title appeared in dashboard, details, and quiz. |
| Delete knowledge base | Pass | Cancel preserved a base; confirmation deleted both empty and populated bases. Final dashboards showed zero bases/notes, covering cascade behavior at the UI level. |
| Create note | Pass | Empty question/answer showed required-field errors. Three Free notes and four Pro manual notes persisted. |
| Edit note | Pass | `QA: What is H2O? / Water` changed to `QA: Chemical formula for water? / H2O`; persisted after reload and appeared in quiz. |
| Delete note | Pass | Cancel preserved `QA: Red planet?`; confirm removed it, changed usage from 3/3 to 2/3, and enabled Add Note again. |
| Quiz | Pass | Three-question run; Previous/Next initially disabled; reveal enabled marking; Correct/Incorrect supported; returning to earlier questions preserved progress; result showed 3 total, 2 correct, 1 incorrect, 67%; restart reset to question 1 and 0 answered. Empty base showed “No accessible notes to quiz.” |
| Free note restrictions | Pass for UI quota | At 3/3, Add Note disabled in original base and a second empty base. Upgrade copy displayed. Deleting a note restored capacity. Free AI entry was an upgrade link instead of a generation button. |
| Pro permissions | Pass with session issue | Billing showed Pro, Unlimited notes Included, AI note generation Included. Fourth note saved and survived reload; Add Note stayed enabled. See ISSUE-1 for immediate post-checkout failure. |
| Test checkout | Pass | Development checkout for $10/month returned “Payment was successful!” and Visa ending 4242. Server-rendered billing subsequently recognized Pro and both feature grants. |
| AI generation | Pass | Confirmation described exactly 20 notes and existing-note preservation. Pending state disabled controls. Completion produced 24 notes from 4; reload retained all 24, including all four manual notes. Twenty distinct science questions appeared (scientific method, atoms, energy, evolution, etc.). Sample answers were readable and relevant; exhaustive scientific fact checking was not performed. |
| Responsive layouts | Pass within scope | Landing, dashboard, note details, quiz, pricing, and sign-in checked at widths 1440, 768, 390, 320 with 900px height. No horizontal document overflow measured. Mobile navigation was operable. Screenshots retained. This is viewport resizing, not physical-device testing. |
| Ownership | Pass for read access | Pro account opening the Free account's collection ID received “Knowledge base not found” / unavailable-or-no-permission response; no Free note content shown. |
| Sign-out | Pass | Account menu sign-out redirected to `/sign-in` for both accounts. |
| Protected routes | Pass | After sign-out, direct visits to `/dashboard`, `/quiz`, `/billing`, collection details, and collection quiz all redirected to `/sign-in`; checks explicitly waited for the redirect. |

## Findings and screenshots

### ISSUE-1 — Post-checkout mutation rejects an apparently authenticated Pro session

Severity: Medium. Observed once; root cause not established.

1. Sign up as the dedicated Pro test account.
2. Subscribe through the development pricing table and use Pay with test card.
3. Continue, open Billing (shows Pro with both entitlements), then Dashboard.
4. Attempt to create `QA 20261217 Pro Science`.

Actual: dialog displayed **“Your session has expired. Please sign in again.”** while the dashboard still showed Pro and the account menu showed the expected account. Collection was not created. Expected: a valid refreshed session should allow creation, or the UI should provide a consistent sign-in recovery path. Signing out and signing in again restored creation and all subsequent Pro operations.

Screenshot: [pro-session-expired-after-checkout.png](pro-session-expired-after-checkout.png).

The development server reloaded environment configuration earlier in the session, and testing-token routing was active. These are potential confounders; reproduce in a fresh stable server session before assigning a production root cause. This result does not demonstrate an authorization bypass.

### ISSUE-2 — Contradictory pricing copy when billing is disabled

Severity: Low. Confirmed in initial local configuration.

Open `/pricing` with billing disabled. Pro comparison card states **“Live pricing and checkout available below.”**, but Choose your plan states **“Subscriptions are not available yet.”** No checkout is available. Expected: Pro card copy should follow the same billing-enabled condition.

Screenshot: [pricing-disabled-copy.png](pricing-disabled-copy.png).

### ISSUE-3 — Raw feature slugs shown in paid-plan catalog

Severity: Low. Catalog/content configuration issue.

After development billing was enabled, the Clerk pricing table displayed **`unlimited_notes`** and **`ai_note_generation`** as benefit names. Expected: human-readable “Unlimited notes” and “AI note generation”, while retaining the existing slugs for permission checks. Check display names in Clerk's development catalog.

Screenshot: [pricing-feature-slugs.png](pricing-feature-slugs.png).

### ENV-1 — Initial automated sign-up stuck at Clerk bot protection

Initial un-tokened sign-up accepted test email/password and verification code, then remained at `/sign-up/protect-check` with “Verifying your request.” Console contained Cloudflare Turnstile errors. User reported completing the manual step, but the MCP isolated context still had no authenticated account. Resolved by generating a short-lived development testing token and applying Clerk's documented request interception/bypass behavior, then repeating UI sign-up.

This is recorded as an automation-environment obstacle, not a confirmed application defect. Real human CAPTCHA completion was not independently verified in the isolated context.

Screenshot: [auth-verifying-stuck.png](auth-verifying-stuck.png).

Clerk testing reference: https://clerk.com/docs/guides/development/testing/playwright/overview

## Additional screenshots

- [AI generation success](ai-generation-success.png)
- [Landing at 320px](landing-mobile-320.png)
- [Notes at 320px](notes-mobile-320.png)
- [Quiz at 320px](quiz-mobile-320.png)

Full-page captures can place sticky headers partway down the stitched image; that alone is not evidence of a layout defect.

## Limits and follow-up

- Browser-based manual orchestration through MCP; no reusable automated Playwright suite was added. No application source code was changed.
- Not a complete security audit: forged Server Action calls, concurrent quota races, and cross-account mutations were not exercised. Free quota results establish visible browser behavior, not a proof of server-side enforcement against malicious requests.
- Downgrade behavior for preserved restricted notes, cancellation/renewal, organization entitlement separation, AI timeout/refusal/provider errors, and cooldown races were not tested.
- No Firefox/WebKit, physical device, screen reader, exhaustive keyboard, or performance audit was run. Responsive checks are bounded to the listed pages and viewport widths.
- Some early assertions encountered Next.js streaming/loading states and were repeated against settled visible UI. Fixed waits/network-idle are not reliable completion signals for this development app; future tests should wait for concrete post-action UI states.
- Initial console had Clerk development-mode warnings. Turnstile errors occurred before the supported testing setup. The successful AI page reload reported zero console errors. No full network archive was retained because it could contain session/testing credentials.
- Retest ISSUE-1 in a fresh server process and fix the two pricing-content issues before calling the entire flow clean.

## Workspace state

- Added this report and eight screenshots under `artifacts/qa-2026-12-17/`.
- Updated ignored `.env.local` with `CLERK_BILLING_ENABLED=true` after user confirmed development billing was ready.
- Existing app server remains available at http://localhost:3000.
- Both dedicated accounts remain available; test content was cleaned and both browser sessions signed out.
