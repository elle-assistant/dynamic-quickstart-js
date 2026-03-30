# Dynamic JS SDK Quickstart — Agent Evaluation Findings

**Evaluator:** Elle (AI coding agent)  
**Date:** 2026-03-25 to 2026-03-26  
**Goal:** Evaluate how well the agent-friendly quickstart docs support LLM/AI coding agents with minimal human intervention.  
**SDK:** `@dynamic-labs-sdk/client`, `@dynamic-labs-sdk/evm`, `@dynamic-labs-sdk/evm/waas`  
**Config:** EVM embedded wallet (WaaS), email OTP auth, npm, Vite, vanilla JS

---

## Result

A working embedded wallet app was produced, but required **multiple human intervention loops**, **source-diving `node_modules`** for correct APIs, and **iterative trial-and-error** to resolve undocumented behaviors. An agent following only the quickstart docs would be blocked at every step past installation.

---

## Observations

### 🔴 OBS-01 — `client.on()` does not exist — runtime crash on first attempt
**What happened:** The most natural assumption for an agent is that the returned client object has an `.on()` method (EventEmitter-style). It doesn't. The app crashes immediately:
```
Uncaught TypeError: client.on is not a function
```
**Correct API:** Standalone imported functions — `onEvent({ event, listener }, client)` from `@dynamic-labs-sdk/client`.  
**Impact:** Hard blocker. Any agent building post-auth UI hits this crash.  
**Docs:** [onEvent reference](https://www.dynamic.xyz/docs/javascript/reference/client/on-event)  
**Fix:** Add `onEvent` example to the quickstart, explicitly note that `client.on()` does not exist.

---

### 🔴 OBS-02 — No post-auth patterns documented in the quickstart
**What happened:** The quickstart ends after client creation + `addEvmExtension()`. There is zero documentation on:
- How to listen for auth state changes
- How to open the auth modal / trigger login
- How to check if a user is already authenticated on page load
- How to log out
- What the user/wallet object looks like after connection

**Impact:** Hard blocker. The quickstart teaches how to install the SDK, not how to use it.  
**Docs:** [JS Quickstart](https://www.dynamic.xyz/docs/javascript/reference/quickstart) · [User & Session Management](https://www.dynamic.xyz/docs/javascript/user-session-management)  
**Fix:** Add a "What to do after connecting" section with working vanilla JS examples.

---

### 🔴 OBS-03 — Build tool requirement absent from prerequisites
**What happened:** Prerequisites state "a JavaScript-compatible environment." The SDK uses ES modules and cannot run without a bundler. Opening `index.html` directly in a browser produces no output and no error.  
**Impact:** Silent failure for any agent scaffolding a plain HTML file.  
**Docs:** [JS Quickstart](https://www.dynamic.xyz/docs/javascript/reference/quickstart)  
**Fix:** Add "requires a module bundler (e.g. Vite)" to prerequisites. Provide a scaffold command.

---

### 🔴 OBS-10 — No built-in modal in vanilla JS — undisclosed major complexity
**What happened:** For external wallets, the React SDK provides `<DynamicWidget />` which handles the entire connect flow. In vanilla JS, there is **no equivalent built-in modal**. An agent must:
1. Call `getAvailableWalletProvidersData()` to list wallet options
2. Build a custom wallet picker UI from scratch
3. Call `connectWithWalletProvider()` per wallet
4. Call `verifyWalletAccount()` to authenticate

None of this is mentioned in the quickstart. The difference between React and vanilla JS is not called out anywhere.  
**Impact:** Hard blocker for anyone building a connect flow without realizing they need to build the entire UI themselves.  
**Docs:** [Authenticate with External Wallets](https://www.dynamic.xyz/docs/javascript/authentication-methods/external-wallets) · [DynamicWidget (React only)](https://www.dynamic.xyz/docs/react/reference/components/dynamicwidget)  
**Fix:** Add a prominent callout: "Unlike the React SDK, vanilla JS has no built-in modal. You must build your own wallet picker UI."

---

### 🔴 OBS-12 — `verifyOTP` parameter name mismatch between docs and types
**What happened:** The docs example shows `verifyOTP({ otpVerification, otp })`. The actual function signature requires `verificationToken`, not `otp`:
```ts
type VerifyOTPParams = {
  otpVerification: OTPVerification;
  verificationToken: string; // ← actual field name
};
```
Calling with `otp` results in:
```
request/body must have required property 'verificationToken'
```
**Impact:** Hard blocker — the code example in docs produces a runtime API error.  
**Docs:** [Authenticate with Email](https://www.dynamic.xyz/docs/javascript/authentication-methods/email)  
**Fix:** Update docs example to use `verificationToken`. This is a direct docs bug.

---

### 🔴 OBS-13 — Embedded wallet address is unavailable immediately after auth
**What happened:** After a successful `verifyOTP()` call, `getWalletAccounts()` returns an empty array. The embedded wallet is created asynchronously post-authentication. There is no documentation that:
- Wallet creation is async
- You must listen for `walletAccountsChanged` event to know when the address is ready
- `userChanged` fires before the wallet is ready

**Impact:** Hard blocker — an agent renders the dashboard immediately after auth and shows an empty/broken address field with no explanation.  
**Docs:** [Creating WaaS Wallet Accounts](https://www.dynamic.xyz/docs/javascript/reference/waas/creating-waas-wallet-accounts) · [onEvent reference](https://www.dynamic.xyz/docs/javascript/reference/client/on-event)  
**Fix:** Document that embedded wallet creation is async. Add example:
```js
onEvent({ event: "walletAccountsChanged", listener: ({ walletAccounts }) => {
  // wallet is now ready, re-render
}}, client);
```

---

### 🟡 OBS-04 — `VITE_` env var prefix not mentioned
**What happened:** Vite only exposes env vars prefixed with `VITE_` to the browser. Not mentioned in docs.  
**Docs:** [JS Quickstart](https://www.dynamic.xyz/docs/javascript/reference/quickstart)  
**Fix:** Add bundler-specific env var note with `VITE_DYNAMIC_ENV_ID` as the Vite example.

---

### 🟡 OBS-05 — No "start here" chain recommendation
**What happened:** 7 chains listed equally. EVM is the obvious default but docs don't say so.  
**Docs:** [Adding Extensions](https://www.dynamic.xyz/docs/javascript/reference/adding-extensions)  
**Fix:** Add a "New to Dynamic? Start with EVM" callout.

---

### 🟡 OBS-06 — No package manager recommendation
**What happened:** npm/yarn/pnpm/bun listed equally with no guidance.  
**Docs:** [JS Quickstart](https://www.dynamic.xyz/docs/javascript/reference/quickstart)  
**Fix:** Recommend npm as default.

---

### 🟡 OBS-07 — Extension timing ambiguity
**What happened:** "Extensions must be added after creating the client" — but no clarity on whether before/after async init.  
**Docs:** [Adding Extensions](https://www.dynamic.xyz/docs/javascript/reference/adding-extensions) · [Initializing the Dynamic Client](https://www.dynamic.xyz/docs/javascript/reference/client/initialize-dynamic-client)  
**Fix:** Clarify: "Call immediately after `createDynamicClient()`, before any other SDK calls."

---

### 🟡 OBS-11 — `onEvent` docs exist but are not linked from the quickstart
**What happened:** An "Events" section with `onEvent`/`offEvent` docs exists in the sidebar — but the quickstart has no link or mention of it. An agent following only the quickstart has no way to discover it.  
**Docs:** [onEvent reference](https://www.dynamic.xyz/docs/javascript/reference/client/on-event) · [offEvent reference](https://www.dynamic.xyz/docs/javascript/reference/client/off-event)  
**Fix:** Link to the Events section from the quickstart. Ideally include a minimal `onEvent` example inline.

---

### 🟠 OBS-08 — 9 high-severity npm audit warnings, no acknowledged fix
**What happened:** All from `axios` in nested `@dynamic-labs-wallet/*` dependencies. `npm audit fix` cannot resolve them.  
**Docs:** [Troubleshooting](https://www.dynamic.xyz/docs/overview/troubleshooting/general)  
**Fix:** Acknowledge in docs that these exist, are non-exploitable in browser contexts, and are tracked.

---

### 🟠 OBS-09 — 916 kB JS bundle flagged by Vite
**What happened:** Vite flags anything over 500 kB. Full EVM extension ~917 kB.  
**Docs:** [Adding EVM Extensions](https://www.dynamic.xyz/docs/javascript/reference/evm/adding-evm-extensions)  
**Fix:** Document expected bundle size. Note that `addWaasEvmExtension` produces a smaller bundle for embedded-only use cases.

---

---

## Assumptions Made by the Agent

These are cases where the agent made a judgment call instead of asking the user — either because the docs gave no guidance, or because the correct answer was not discoverable without trying.

| # | Assumption | Why it was made | Was it correct? |
|---|---|---|---|
| 1 | **Use Vite as the bundler** | Docs say "JavaScript-compatible environment" — no bundler mentioned | ✅ Worked |
| 2 | **Use npm as the package manager** | No recommendation given; npm is universal default | ✅ Worked |
| 3 | **Start with EVM chain** | 7 chains listed with no guidance on which to start with | ✅ Correct for most developers |
| 4 | **`client.on()` exists for event listening** | Standard EventEmitter pattern; no docs on correct API | ❌ Crashed — `onEvent()` is correct |
| 5 | **`client.ui.auth.show()` opens the auth modal** | Inferred from React SDK patterns; `client.ui` namespace seemed logical | ❌ Crashed — `client.ui` doesn't exist in vanilla JS |
| 6 | **`userChanged` is the correct event name for auth state** | Discovered by reading TypeScript `.d.ts` files in `node_modules` | ✅ Correct |
| 7 | **`verifyOTP({ otpVerification, otp })` is the correct call** | Followed the docs example exactly | ❌ Failed — correct param is `verificationToken` |
| 8 | **Wallet address is available immediately after `userChanged`** | No documentation on async wallet creation | ❌ Wrong — wallet creation is async and manual |
| 9 | **`walletAccountsChanged` would re-render with the address** | Correct event discovered via TypeScript types | ⚠️ Partially — wallet still empty because creation wasn't triggered |
| 10 | **Embedded wallet is created automatically after auth** | Flutter docs say this explicitly; no JS equivalent clarification | ❌ Wrong — must call `createWaasWalletAccounts()` explicitly |

**Summary:** 4 out of 10 assumptions were wrong, and all 4 led to crashes or broken UI. Every incorrect assumption stemmed from a documentation gap, not an unreasonable inference.

---

## Recommendations

Prioritised by impact. The 🔴 items would each have unblocked the agent without human intervention.

### 🔴 P0 — Fix the docs bug first
**OBS-12: `verifyOTP` parameter mismatch** — The code example in the docs is wrong. It shows `otp` but the function requires `verificationToken`. This is the easiest fix and produces the most confusing error. Update the example immediately.  
→ [Authenticate with Email](https://www.dynamic.xyz/docs/javascript/authentication-methods/email)

### 🔴 P0 — Add a "Building your first UI" section to the quickstart
The quickstart currently ends at SDK installation. Add a minimal but complete continuation covering:
1. Listening for auth state: `onEvent({ event: "userChanged", listener }, client)`
2. Creating an embedded wallet: `createWaasWalletAccounts({ chains: missingChains }, client)`
3. Reading the wallet: `getWalletAccounts(client)`
4. Logging out: `logout(client)`

This single addition would have resolved OBS-02, OBS-13, and OBS-15.  
→ [JS Quickstart](https://www.dynamic.xyz/docs/javascript/reference/quickstart) · [onEvent](https://www.dynamic.xyz/docs/javascript/reference/client/on-event) · [Creating WaaS Wallet Accounts](https://www.dynamic.xyz/docs/javascript/reference/waas/creating-waas-wallet-accounts)

### 🔴 P0 — Disclose that vanilla JS has no built-in modal
Add a clear callout at the top of the vanilla JS quickstart:
> "Unlike the React SDK which provides `<DynamicWidget />`, the JavaScript SDK has no built-in UI. You are responsible for building your own auth and wallet picker interface."

This sets accurate expectations and prevents hours of searching for a modal that doesn't exist.  
→ [DynamicWidget (React)](https://www.dynamic.xyz/docs/react/reference/components/dynamicwidget) · [Authenticate with External Wallets (JS)](https://www.dynamic.xyz/docs/javascript/authentication-methods/external-wallets)

### 🔴 P0 — Document embedded wallet creation as a required explicit step
State clearly in the WaaS quickstart:
> "After authentication, call `createWaasWalletAccounts()` to generate the user's embedded wallet. This does not happen automatically."

Include the code snippet. This is the single most surprising behaviour in the SDK.  
→ [Creating WaaS Wallet Accounts](https://www.dynamic.xyz/docs/javascript/reference/waas/creating-waas-wallet-accounts) · [Checking if WaaS is Enabled](https://www.dynamic.xyz/docs/javascript/reference/waas/checking-if-waas-is-enabled)

### 🟡 P1 — Add prerequisites to the quickstart
Current: "a JavaScript-compatible environment"
Should be:
- A module bundler (Vite recommended — include scaffold command)
- Embedded wallets enabled in the Dynamic dashboard
- Email auth enabled in the Dynamic dashboard
- `VITE_` prefix required for env vars when using Vite

### 🟡 P1 — Link the Events section from the quickstart
`onEvent` docs exist but live in an isolated sidebar section. Add a link and one-line example to the quickstart so agents can discover the event API without source-diving.

### 🟡 P1 — Add a "recommended for most developers" default to each choice
Chain selection, extension type, and package manager all present options with zero guidance. For each, add a callout like:
> "New to Dynamic? We recommend EVM + `addWaasEvmExtension` + npm to get started."

### 🟠 P2 — Add an end-to-end vanilla JS example to the docs
The React SDK has complete working examples throughout. The JS SDK docs are reference-only. A single working example app (email OTP → embedded wallet → dashboard) that developers can clone and run would reduce integration time dramatically.

### 🟠 P2 — Acknowledge the npm audit warnings
9 high-severity vulnerabilities appear on install. Add a known issues note so developers don't stop at this step unnecessarily.

---

## What Worked Well

- The agent-friendly prompt structure (structured markdown) — the intent is excellent
- `createDynamicClient()` API is clean and intuitive
- Extension pattern `addEvmExtension(client)` / `addWaasEvmExtension(client)` is simple
- Package mapping table is clear and accurate
- TypeScript declaration files are well-typed once discovered
- `sendEmailOTP()` / `verifyOTP()` flow works correctly once the right parameter names are used

---

## Agent-Friendliness Score

| Area | Score | Notes |
|---|---|---|
| Prerequisites clarity | 3/10 | Missing bundler, no env var guidance |
| Installation guidance | 8/10 | Clear and correct |
| Post-auth patterns | 1/10 | Entirely absent |
| Event/state API | 1/10 | Wrong API assumed; correct API undiscovered without source diving |
| Embedded wallet specifics | 0/10 | Async creation undocumented; no modal disclosure |
| Error recovery | 1/10 | No guidance; parameter name mismatch causes API error |
| **Overall** | **2.3/10** | Installable but not usable from docs alone |

---

## Files

- `index.html` — minimal HTML shell
- `main.js` — working vanilla JS app with embedded wallet + email OTP
- `.env.example` — environment variable template
- `FINDINGS.md` — this document
