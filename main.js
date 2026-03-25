// ─── AGENT OBSERVATION LOG ───────────────────────────────────────────────────
// OBS-01 [BLOCKER] Build tool not mentioned in prerequisites
//   The quickstart says "a JavaScript-compatible environment" but the SDK uses
//   ES modules and requires a bundler. A plain index.html + <script> won't work.
//   Agent chose Vite as the most common vanilla JS bundler — this was NOT guided
//   by the docs. A naive agent or developer would hit a silent failure.
//
// OBS-02 [FRICTION] No package manager recommendation
//   Docs list npm/yarn/pnpm/bun equally with no default or recommendation.
//   Agent must ask the user or make an arbitrary choice.
//
// OBS-03 [FRICTION] No "start here" chain recommendation
//   7 chains listed with no guidance on which to use first. EVM is the obvious
//   default for most developers but the docs don't say that.
//
// OBS-04 [FRICTION] Vite env var prefix (VITE_) not mentioned in docs
//   Vite requires env vars to be prefixed with VITE_ to expose them to the
//   browser bundle. The docs say nothing about this. Agent must know Vite
//   conventions independently.
//
// OBS-05 [BLOCKER] No post-auth patterns documented (this is the biggest gap)
//   The quickstart ends after client creation + addEvmExtension(client).
//   There is NO documentation on:
//     - How to listen for auth state changes (event name? callback shape?)
//     - How to open the connect modal programmatically
//     - How to check if a user is already authenticated on load
//     - How to log out
//     - What the user/wallet object looks like after connection
//   Every pattern below is INFERRED, not documented.
//
// OBS-06 [AMBIGUITY] Extension timing not specified
//   Docs say "extensions must be added after creating the client" but don't
//   clarify if they must be added before the client is used, before any UI
//   renders, or if there's an async initialization step.
//
// OBS-07 [WARNING] 9 high-severity npm audit vulnerabilities on install
//   All stem from axios in nested @dynamic-labs-wallet/* dependencies.
//   No fix available. Docs don't acknowledge this. A security-conscious
//   developer or agent would stop here without guidance.
//
// OBS-08 [WARNING] 916 kB JS bundle (full EVM extension)
//   Vite flags this as oversized. Docs mention the standalone addWaasEvmExtension
//   as a smaller alternative but don't quantify the size difference or recommend
//   it for quickstarts. An agent optimizing for bundle size would be confused
//   about which to choose.
// ─────────────────────────────────────────────────────────────────────────────

import { createDynamicClient } from "@dynamic-labs-sdk/client";
import { addEvmExtension } from "@dynamic-labs-sdk/evm";

// OBS-04: VITE_ prefix required by Vite — not mentioned in quickstart docs
const ENV_ID = import.meta.env.VITE_DYNAMIC_ENV_ID;

if (!ENV_ID) {
  document.getElementById("app").innerHTML = `
    <p style="color:#f87171;font-family:sans-serif;padding:2rem;text-align:center">
      ❌ Missing VITE_DYNAMIC_ENV_ID — add it to your .env file
    </p>`;
  throw new Error("Missing VITE_DYNAMIC_ENV_ID");
}

// ─── Client Init ──────────────────────────────────────────────────────────────
// Docs provide this pattern clearly ✅
const client = createDynamicClient({
  environmentId: ENV_ID,
  metadata: {
    name: "Dynamic Quickstart JS SDK",
    url: window.location.origin,
  },
});

// Docs specify extensions go after client creation ✅
// OBS-06: Unclear if this must happen before any UI renders or async init
addEvmExtension(client);

// ─── Styles ──────────────────────────────────────────────────────────────────
const css = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    background: #0f0f0f; color: #f0f0f0;
    min-height: 100vh; display: flex; align-items: center; justify-content: center;
  }
  #app { display: flex; flex-direction: column; align-items: center; gap: 24px; padding: 24px; }
  h1 { font-size: 1.5rem; font-weight: 600; color: #fff; letter-spacing: -0.02em; }
  .subtitle { color: #888; font-size: 0.9rem; }
  .connect-btn {
    background: #5b5bd6; color: #fff; border: none; border-radius: 10px;
    padding: 14px 32px; font-size: 1rem; font-weight: 600; cursor: pointer;
    transition: background 0.2s;
  }
  .connect-btn:hover { background: #4747c2; }
  .card {
    background: #1a1a1a; border: 1px solid #2a2a2a; border-radius: 16px;
    padding: 24px; width: 100%; max-width: 400px;
    display: flex; flex-direction: column; gap: 16px;
  }
  .card-label { font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #666; }
  .address-row {
    display: flex; align-items: center; justify-content: space-between;
    background: #111; border: 1px solid #222; border-radius: 8px; padding: 10px 14px;
  }
  .address { font-family: monospace; font-size: 0.95rem; color: #ddd; }
  .copy-btn {
    background: #252525; border: 1px solid #333; border-radius: 6px;
    color: #aaa; cursor: pointer; padding: 4px 10px; font-size: 0.75rem;
    transition: all 0.15s;
  }
  .copy-btn:hover { background: #333; color: #fff; }
  .network-row { display: flex; align-items: center; gap: 10px; }
  .dot { width: 8px; height: 8px; border-radius: 50%; background: #4ade80; }
  .network-name { font-size: 0.9rem; color: #ccc; font-weight: 500; }
  .divider { border: none; border-top: 1px solid #222; }
  .disconnect-btn {
    background: transparent; border: 1px solid #3a1f1f; border-radius: 8px;
    color: #f87171; cursor: pointer; padding: 10px; font-size: 0.875rem;
    font-weight: 500; transition: background 0.15s; width: 100%;
  }
  .disconnect-btn:hover { background: #1f1010; }
`;
const styleEl = document.createElement("style");
styleEl.textContent = css;
document.head.appendChild(styleEl);

// ─── Helpers ─────────────────────────────────────────────────────────────────
const truncate = (addr) => (addr ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : "—");

// ─── Views ───────────────────────────────────────────────────────────────────
function renderConnect() {
  document.getElementById("app").innerHTML = `
    <h1>Dynamic Quickstart</h1>
    <p class="subtitle">Connect your wallet to get started</p>
    <button class="connect-btn" id="connect-btn">Connect Wallet</button>
  `;
  // OBS-05a: client.ui.auth.show() is NOT documented in the quickstart.
  // Inferred from SDK's ui namespace. Could also be client.auth.show() or
  // client.modal.open() — no way to know without docs or source exploration.
  document.getElementById("connect-btn").addEventListener("click", () => {
    client.ui.auth.show();
  });
}

function renderDashboard(user) {
  // OBS-05b: user object shape is entirely undocumented in the quickstart.
  // The following field paths are GUESSED based on common SDK conventions.
  // If any field name is wrong, it fails silently (undefined), not with an error.
  const wallet = user?.wallets?.[0];
  const address = wallet?.address ?? "";
  const network = wallet?.chain ?? wallet?.network ?? "Unknown";

  document.getElementById("app").innerHTML = `
    <h1>Dynamic Quickstart</h1>
    <div class="card">
      <span class="card-label">Connected Wallet</span>
      <div class="address-row">
        <span class="address">${truncate(address)}</span>
        <button class="copy-btn" id="copy-btn">Copy</button>
      </div>
      <div class="network-row">
        <div class="dot"></div>
        <span class="network-name">${network}</span>
      </div>
      <hr class="divider" />
      <button class="disconnect-btn" id="disconnect-btn">Disconnect</button>
    </div>
  `;

  document.getElementById("copy-btn").addEventListener("click", () => {
    navigator.clipboard.writeText(address).then(() => {
      const btn = document.getElementById("copy-btn");
      btn.textContent = "Copied!";
      setTimeout(() => (btn.textContent = "Copy"), 1500);
    });
  });

  // OBS-05c: client.auth.logout() is NOT documented in the quickstart.
  // Inferred from auth namespace conventions.
  document.getElementById("disconnect-btn").addEventListener("click", () => {
    client.auth.logout();
  });
}

// ─── Auth State ───────────────────────────────────────────────────────────────
// OBS-05d: "authStateChanged" event name is NOT documented anywhere in the quickstart.
// The callback signature { authenticated, user } is also undocumented.
// This is the single most critical gap — without this, no post-auth UI is possible.
client.on("authStateChanged", ({ authenticated, user }) => {
  if (authenticated) {
    renderDashboard(user);
  } else {
    renderConnect();
  }
});

// ─── Boot ─────────────────────────────────────────────────────────────────────
// OBS-05e: No documented way to check existing auth state on page load.
// client.auth?.isAuthenticated?.() is guessed. Without this, returning users
// always see the connect screen even if already logged in.
try {
  const alreadyAuthed = client.auth?.isAuthenticated?.() ?? false;
  if (alreadyAuthed) {
    renderDashboard(client.auth?.user);
  } else {
    renderConnect();
  }
} catch (e) {
  // SDK may not be ready synchronously — fall back to connect view
  renderConnect();
}
