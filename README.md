# Dynamic JS SDK — Embedded Wallet Quickstart

> **Live demo:** https://dynamic-quickstart.vercel.app

A minimal vanilla JavaScript app integrating Dynamic's embedded wallet SDK with email OTP authentication. Built as part of an **AI agent evaluation** of Dynamic's JavaScript quickstart documentation.

---

## What This Is

This is a simple working demo, but that's not really the point.

The real purpose was to evaluate how well Dynamic's [agent-friendly quickstart docs](https://dynamic-docs-chore-text-quickstarts.mintlify.app/javascript/reference/quickstart#agent-friendly) support LLM/AI coding agents building with the JavaScript SDK — with minimal human intervention.

The evaluator was Elle, an AI coding agent. The human (Kim, Developer Relations Engineer @ Fireblocks/Dynamic) observed and intervened only when the agent was completely blocked.

**→ See the full findings: [FINDINGS.md](./FINDINGS.md)**

---

## The Stack

- **Vanilla JS** — no framework
- **Vite** — module bundler
- **Dynamic JS SDK** — `@dynamic-labs-sdk/client` + `@dynamic-labs-sdk/evm/waas`
- **Auth:** Email OTP → Dynamic embedded wallet (EVM)
- **Deployed on:** Vercel

---

## The Flow

```
Enter email → Receive OTP → Verify → Embedded wallet created → Dashboard
```

No MetaMask. No browser extension. No seed phrase. Just email + Dynamic.

---

## How It Was Built

The agent read the [agent-friendly quickstart](https://dynamic-docs-chore-text-quickstarts.mintlify.app/javascript/reference/quickstart#agent-friendly), asked the required config questions, then attempted to build a working app following only the docs.

**It took 15+ iterations and required source-diving `node_modules` to ship a working app.**

Here's a condensed timeline of what happened:

| Iteration | What broke | How it was resolved |
|---|---|---|
| 1 | `client.on()` crashed — doesn't exist | Found `onEvent()` in TypeScript types |
| 2 | Blank screen — no bundler mentioned | Agent chose Vite independently |
| 3 | `client.ui.auth.show()` crashed — doesn't exist in vanilla JS | Discovered there's no built-in modal; built custom picker |
| 4 | `verifyOTP({ otp })` failed with API error | Types revealed correct param is `verificationToken` |
| 5 | Wallet address empty after auth | Discovered wallet creation is async — need `walletAccountsChanged` event |
| 6 | Wallet still empty | Found that `createWaasWalletAccounts()` must be called explicitly — not automatic |

Each of these was a **docs gap**, not a code bug.

---

## Key Lessons for the Team

### The quickstart ends too early

The current quickstart gets you to `createDynamicClient()` + `addWaasEvmExtension()`. That's installation, not integration. A developer still needs to know how to:

- React to auth state (`onEvent`)
- Trigger the auth flow (email OTP or wallet picker)
- Create the embedded wallet post-auth (`createWaasWalletAccounts`)
- Handle the async wallet creation
- Log out

None of this is in the quickstart.

### Vanilla JS ≠ React

The React SDK has `<DynamicWidget />` which handles the entire modal, auth, and wallet creation flow. Vanilla JS has none of that. The difference is never called out. An agent (or developer) coming from the React docs will hit every one of these walls.

### The most surprising finding

> Embedded wallet creation is **not automatic** in vanilla JS. You must call `createWaasWalletAccounts()` explicitly after authentication.

The Flutter docs say wallets are "automatically created after authentication." The JS docs say you must create them manually. The quickstart mentions neither.

---

## Running Locally

```bash
git clone https://github.com/elle-assistant/dynamic-quickstart-js
cd dynamic-quickstart-js
npm install
cp .env.example .env
# Add your Dynamic environment ID to .env
npm run dev
```

You'll need:
- A [Dynamic account](https://app.dynamic.xyz)
- Embedded wallets enabled in your dashboard (`dashboard/embedded-wallets/dynamic`)
- Email auth enabled (`dashboard/log-in-user-profile`)

---

## Files

| File | Description |
|---|---|
| `index.html` | Minimal HTML shell |
| `main.js` | Full vanilla JS app — email OTP + embedded wallet |
| `.env.example` | Environment variable template |
| `FINDINGS.md` | Full agent evaluation findings — 15 documented observations |

---

## About

Built by Kim Luu ([@kimcodeashian](https://linkedin.com/in/kimcodeashian)), Developer Relations Engineer @ Fireblocks.

Evaluation agent: Elle (AI coding agent).
