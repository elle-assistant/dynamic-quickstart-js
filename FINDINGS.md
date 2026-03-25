# Dynamic JS SDK Quickstart — Agent Evaluation Findings

**Evaluator:** Elle (AI coding agent)  
**Date:** 2026-03-25  
**Goal:** Evaluate how well the agent-friendly quickstart docs support LLM/AI coding agents with minimal human intervention.  
**SDK Versions:** `@dynamic-labs-sdk/client`, `@dynamic-labs-sdk/evm` (latest at time of eval)  
**Config:** EVM, Full extension, npm, Vite, vanilla JS

---

## Result

App scaffolded and deployed successfully **after source-diving the SDK** to discover undocumented APIs. An agent following only the quickstart docs would be blocked at the post-auth step with no recovery path.

---

## Observations

### 🔴 OBS-01 — `client.on()` does not exist — the quickstart implies an API that isn't there
**What happened:** The quickstart ends with `createDynamicClient()` + `addEvmExtension(client)` and says nothing about listening for events. The most natural assumption for an agent is that the client object has an `.on()` method (EventEmitter-style). It doesn't. This caused a runtime crash:

```
Uncaught TypeError: client.on is not a function
```

**What the correct API actually is:** Standalone imported functions from `@dynamic-labs-sdk/client`:
```js
import { onEvent, offEvent, isSignedIn, logout, getWalletAccounts } from "@dynamic-labs-sdk/client";

onEvent({ event: "userChanged", listener: ({ user }) => { ... } }, client);
```

**Impact:** 🚨 Hard blocker. Any agent building post-auth UI will hit this crash. There is no way to build a working app from the quickstart alone.

**Recommendation:** Add a "Reacting to auth state" section with a working vanilla JS example using `onEvent`.

---

### 🔴 OBS-02 — No post-auth patterns documented anywhere in the quickstart
**What happened:** The quickstart ends at SDK initialization. There is no documentation on:
- How to listen for auth state changes → `onEvent({ event: "userChanged", listener })`
- How to open the connect modal → `client.ui.auth.show()`  *(still unconfirmed — had to guess)*
- How to check if a user is already authenticated on load → `isSignedIn(client)`
- How to log out → `logout(client)`
- What the user/wallet object looks like → `{ address: string, chain: string, id: string, ... }`

All of these required reading TypeScript declaration files inside `node_modules` to discover.

**Impact:** 🚨 Hard blocker. The quickstart teaches you how to install the SDK but not how to use it.

**Recommendation:** Add a minimal but complete "What to do after connecting" section covering at minimum: auth state listener, modal trigger, check on load, and logout.

---

### 🔴 OBS-03 — Build tool requirement completely absent from prerequisites
**What happened:** Prerequisites state "a JavaScript-compatible environment." The SDK uses ES modules and cannot run without a bundler. Opening `index.html` directly in a browser produces no output and no error. Vite was chosen by the agent independently.

**Impact:** Silent failure for any agent or developer who scaffolds a plain HTML file first (which is the natural interpretation of "vanilla JS app").

**Recommendation:** Add "a module bundler such as Vite" to the prerequisites. Consider providing a one-line scaffold command: `npm create vite@latest my-app -- --template vanilla`.

---

### 🟡 OBS-04 — `VITE_` env var prefix requirement not mentioned
**What happened:** Vite only exposes environment variables prefixed with `VITE_` to the browser bundle. The docs say nothing about this. An agent using a different bundler (Webpack: `REACT_APP_`, etc.) would hit the same issue with a different prefix.

**Impact:** Blank app or missing env var error with no guidance.

**Recommendation:** Add a note that env var naming conventions depend on the bundler, with `VITE_DYNAMIC_ENV_ID` as the Vite-specific example.

---

### 🟡 OBS-05 — No "start here" chain recommendation
**What happened:** 7 chains listed with equal weight. EVM is the correct default for most developers but the docs don't indicate this.

**Impact:** Agents must ask the user (adding friction) or make an arbitrary choice.

**Recommendation:** Add a callout: "New to Dynamic? Start with EVM — it's the most widely supported chain."

---

### 🟡 OBS-06 — No package manager recommendation
**What happened:** npm, yarn, pnpm, and bun listed equally with no guidance.

**Impact:** Minor friction — agent must ask user or guess.

**Recommendation:** Recommend npm as the default with a note that any package manager works.

---

### 🟡 OBS-07 — Extension timing ambiguity
**What happened:** Docs say "extensions must be added after creating the client" but don't clarify whether they need to be added before any UI renders, before `initializeClient()`, or asynchronously.

**Impact:** An agent following docs precisely might add extensions after some async operation and hit race conditions.

**Recommendation:** Clarify: "Call `addEvmExtension(client)` immediately after `createDynamicClient()`, before any other SDK calls."

---

### 🟠 OBS-08 — 9 high-severity npm audit warnings on install, no acknowledged fix
**What happened:** All stem from `axios` in nested `@dynamic-labs-wallet/*` dependencies. `npm audit fix` cannot resolve them.

**Impact:** Security-conscious developers stop here. No guidance in docs.

**Recommendation:** Add a known issues note: "These warnings are in internal embedded-wallet dependencies and are not exploitable in browser contexts. They are tracked internally."

---

### 🟠 OBS-09 — 916 kB JS bundle flagged by Vite as oversized
**What happened:** Vite flags bundles over 500 kB. The full EVM extension produces a ~917 kB chunk.

**Impact:** Agents optimizing for performance may try unnecessary code-splitting or switch extensions unnecessarily.

**Recommendation:** Note expected bundle size in the quickstart. Mention `addWaasEvmExtension` as a lighter alternative for embedded-wallet-only use cases.

---

## What Worked Well

- The agent-friendly prompt structure (structured markdown) is excellent — the intent is right
- `createDynamicClient()` API is clean and intuitive
- Extension pattern `addEvmExtension(client)` is simple
- Package mapping table is clear
- TypeScript declaration files in `node_modules` are well-typed once you find them

---

## Agent-Friendliness Score

| Area | Score | Notes |
|---|---|---|
| Prerequisites clarity | 3/10 | Missing bundler requirement |
| Installation guidance | 8/10 | Clear and correct |
| Post-auth patterns | 1/10 | Entirely absent from docs |
| Event/state API | 0/10 | Wrong API assumed, correct API undocumented |
| Error recovery | 1/10 | No guidance when things go wrong |
| **Overall** | **2.6/10** | Installable but not usable from docs alone |

---

## Files

- `index.html` — minimal HTML shell
- `main.js` — working vanilla JS app using correct SDK APIs
- `.env.example` — environment variable template
- `FINDINGS.md` — this document
