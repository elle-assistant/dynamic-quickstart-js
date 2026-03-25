import {
  createDynamicClient,
  onEvent,
  isSignedIn,
  logout,
  getWalletAccounts,
} from "@dynamic-labs-sdk/client";
import { addEvmExtension } from "@dynamic-labs-sdk/evm";

// ─── Client ───────────────────────────────────────────────────────────────────
const ENV_ID = import.meta.env.VITE_DYNAMIC_ENV_ID;

if (!ENV_ID) {
  document.getElementById("app").innerHTML = `
    <p style="color:#f87171;font-family:sans-serif;padding:2rem;text-align:center">
      ❌ Missing VITE_DYNAMIC_ENV_ID — create a .env file (see .env.example)
    </p>`;
  throw new Error("Missing VITE_DYNAMIC_ENV_ID");
}

const client = createDynamicClient({
  environmentId: ENV_ID,
  metadata: {
    name: "Dynamic Quickstart JS SDK",
    url: window.location.origin,
  },
});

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
  document.getElementById("connect-btn").addEventListener("click", () => {
    client.ui.auth.show();
  });
}

function renderDashboard() {
  const wallets = getWalletAccounts(client);
  const wallet = wallets[0];
  const address = wallet?.address ?? "";
  const network = wallet?.chain ?? "Unknown";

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

  document.getElementById("disconnect-btn").addEventListener("click", () => {
    logout(client);
  });
}

// ─── Auth State ───────────────────────────────────────────────────────────────
onEvent({ event: "userChanged", listener: ({ user }) => {
  if (user) {
    renderDashboard();
  } else {
    renderConnect();
  }
}}, client);

// ─── Boot ─────────────────────────────────────────────────────────────────────
if (isSignedIn(client)) {
  renderDashboard();
} else {
  renderConnect();
}
