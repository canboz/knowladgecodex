# Clerk Billing development setup

This app uses the installed `@clerk/nextjs` 7 SDK for personal (B2C) subscriptions.
No Stripe SDK, custom subscription database, metadata-based plan flags, or webhook
is required for session-based plan/feature checks. Dashboard setup below is manual;
the code does not enable Billing or create plans on your behalf.

## 1. Enable test billing

1. Open [Clerk Dashboard](https://dashboard.clerk.com/) and select this app's
   **Development** instance (the existing application is `app_3NVxBqc07CdbW9r76qATHlSVkrW`).
2. Open **Billing → Settings** and enable Billing for **Users**.
3. Select **Clerk development gateway**. It uses Clerk's shared Stripe test account.
   Keep this setup on the Development instance; no live payment gateway is needed.
4. In `.env.local`, use the `pk_test_` publishable key and `sk_test_` secret key from
   that same instance. Never commit `.env.local`. The current local keys were
   verified to have test prefixes without displaying their values.

Clerk Billing is distinct from Stripe Billing: configure the catalog in Clerk,
not as Stripe products. See the [official B2C setup guide](https://clerk.com/docs/nextjs/guides/billing/for-b2c).

## 2. Configure the catalog

Go to **Billing → Subscription plans → Plans for Users**.

| Plan | Slug | Price | Features |
| --- | --- | --- | --- |
| Free | `free` | $0 default plan | Up to 3 notes total across all knowledge bases, quizzes; no Pro feature grants |
| Pro | `pro` | Choose a test price, e.g. USD 9/month | `unlimited_notes`, `ai_note_generation` |

1. Edit Clerk's automatically created default free plan: set its name to **Free**,
   its slug to `free`, and make it publicly available. Do not create a second
   default plan. Set its description to "Up to 3 notes total across all knowledge bases".
   [Default plan behavior](https://clerk.com/docs/guides/billing/default-plans).
2. Select **Add Plan**, choose **Pro**, set slug `pro`, and set a monthly test price.
   The example price above is a testing suggestion, not a configured or final price.
   Make the plan publicly available. Leave trials off for the initial test.
3. In Pro's **Features** section, create and attach both features below. Make them
   publicly available so they appear on the pricing table.

| Display name | Feature slug |
| --- | --- |
| Unlimited notes | `unlimited_notes` |
| AI note generation | `ai_note_generation` |

Do not attach these features to Free. Slugs must match
`src/lib/billing/config.ts` exactly; the `user:` prefix is used only in code,
not in the Dashboard slug fields. Feature grants are checked independently of
the plan name, so a Pro label alone does not bypass missing feature configuration.

After completing Dashboard setup, add `CLERK_BILLING_ENABLED=true` to `.env.local`
and restart `npm run dev`. Leave it false or unset while Billing is disabled.
This server-only flag prevents Clerk's pricing/checkout components from mounting
before Billing is enabled; it does not enable Billing or grant paid entitlements.

## 3. Test the integration

1. Run `npm run dev`, sign in with a development user, and open `/pricing`.
   Clerk's `<PricingTable for="user" />` reads the published catalog directly.
2. Open `/billing`. Free users should see Free with neither Pro feature included.
   If the plan is unavailable, check Billing enablement and slugs, then refresh
   the session. An unrecognized/missing plan is never treated as Pro.
3. Choose Pro from `/pricing` and complete checkout through the development gateway
   using Stripe test payment details. For example, use `4242 4242 4242 4242`, a
   future expiration, and any three-digit CVC. See [Stripe test cards](https://docs.stripe.com/testing#cards).
4. Select Continue to return to `/billing`: expect Pro and both features included.
   Clerk checks use verified session claims; allow the session token to refresh
   after a plan change, or sign out and sign in again during testing.
5. Open the account menu → **Manage account** to manage the subscription using
   Clerk's built-in profile billing UI. Test cancellation and downgrade; a scheduled
   cancellation can retain access through the paid period. Verify feature access
   after the actual downgrade takes effect and the session refreshes.
6. Also test a signed-out request and a user whose active Organization has Pro
   while their personal subscription is Free: organization entitlements must not
   grant personal features.

## Server-side helpers

All helpers live in `src/services/billing.ts` and derive identity from `auth()`.
Never pass a client user ID, subscription label, or metadata flag to authorize access.

| Helper | Result |
| --- | --- |
| `getCurrentUserBilling()` | Verified user ID, `free`/`pro`/`unknown`, and feature booleans; `null` when signed out |
| `getCurrentUserPlan()` | Plan slug or `null` when signed out |
| `hasBillingFeature(feature)` | Boolean for the typed feature slug; false when signed out |
| `requireBillingFeature(feature)` | Typed success with verified user ID, or `UNAUTHENTICATED` / `FEATURE_REQUIRED` |
| `getCurrentUserSubscription()` | Detailed SDK Billing subscription for the current user; `null` when signed out |

Use `requireBillingFeature(BILLING_FEATURES.aiNoteGeneration)` inside a future AI
Server Action, validate the action payload with Zod, and verify knowledge base
ownership using the returned user ID before generating/inserting anything. For
note limits, creation already checks `unlimitedNotes` before enforcing the Free quota. Authorization
helpers use `has({ feature: 'user:...' })`, not a hardcoded Pro-to-feature mapping.

`getCurrentUserSubscription()` uses the installed SDK's supported
`(await clerkClient()).billing.getUserBillingSubscription(userId)` method for
detailed reads. It does not reinterpret subscription statuses for authorization;
`has()` remains the entitlement source. SDK/network errors propagate rather than
silently turning into a plan grant. Keep the raw subscription resource server-side.

## Scope and next decisions

- Free permits **3 notes total across all owned knowledge bases**. Creation checks
  the verified `unlimited_notes` feature and otherwise applies the Free cap.
  A Neon HTTP batch acquires a per-user PostgreSQL transaction advisory lock,
  counts across owned bases, and inserts only below the limit using READ COMMITTED
  isolation. Simultaneous Free requests cannot create a fourth note. Unknown plans
  receive the Free cap unless Clerk explicitly grants the unlimited feature.
  Downgrade preserves all notes but limits reading, editing, and quizzes to the
  account's three oldest notes (`createdAt ASC, id ASC`), computed before filtering
  by knowledge base. Restricted content is filtered in SQL and never sent to the
  client; only ID/date placeholders and an ownership-checked delete action remain
  available. Deleting an accessible note unlocks the next oldest across the account.
  Users above the cap must reduce their total or upgrade before adding notes.
- `/pricing` shows current plan and usage, responsive Free/Pro benefit cards,
  Clerk's pricing table, and a Clerk checkout upgrade button using the public Pro
  plan ID fetched from the Billing API. Prices and payments remain Clerk-managed.
- AI generation is still a future feature. This change configures its entitlement
  and authorization helper, not an AI provider or generation action.
- No live purchases, production gateway changes, or database subscription records
  are introduced. Pricing comes from the development Dashboard, not hardcoded UI.
- A production launch needs separate production instance/gateway configuration.

## Verification

`npm run test:billing` checks signed-out/pending sessions, Free/Pro feature grants,
missing claims, independent feature checks, personal-vs-organization scope,
subscription reads for the current user, and safe failure behavior using SDK mocks.
Real checkout still requires completing the Dashboard setup and test flow above.
