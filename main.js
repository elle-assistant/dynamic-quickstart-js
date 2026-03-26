import {
  createDynamicClient,
  onEvent,
  isSignedIn,
  logout,
  getWalletAccounts,
  getAvailableWalletProvidersData,
  connectWithWalletProvider,
  verifyWalletAccount,
} from "@dynamic-labs-sdk/client";
import { addEvmExtension } from "@dynamic-labs-sdk/evm";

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
  metadata: { name: "Dynamic Quickstart JS SDK", url: window.location.origin },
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
  #app { display: flex; flex-direction: column; align-items: center; gap: 24px; padding: 24px; width: 100%; }
  h1 { font-size: 1.5rem; font-weight: 600; color: #fff; letter-spacing: -0.02em; }
  .subtitle { color: #888; font-size: 0.9rem; }

  /* Wallet picker */
  .wallet-list { display: flex; flex-direction: column; gap: 10px; width: 100%; max-width: 380px; }
  .wallet-btn {
    display: flex; align-items: center; gap: 14px;
    background: #1a1a1a; border: 1px solid #2a2a2a; border-radius: 12px;
    padding: 14px 16px; cursor: pointer; color: #e0e0e0;
    font-size: 0.95rem; font-weight: 500; text-align: left;
    transition: background 0.15s, border-color 0.15s;
  }
  .wallet-btn:hover { background: #222; border-color: #444; }
  .wallet-btn img { width: 28px; height: 28px; border-radius: 6px; }
  .wallet-btn .wallet-name { flex: 1; }
  .wallet-btn .arrow { color: #555; font-size: 1rem; }
  .wallet-btn:disabled { opacity: 0.5; cursor: not-allowed; }

  /* Dashboard card */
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
  .dot { width: 8px; height: 8px; border-radius: 50%; background: #4ade80; flex-shrink: 0; }
  .network-name { font-size: 0.9rem; color: #ccc; font-weight: 500; }
  .divider { border: none; border-top: 1px solid #222; }
  .disconnect-btn {
    background: transparent; border: 1px solid #3a1f1f; border-radius: 8px;
    color: #f87171; cursor: pointer; padding: 10px; font-size: 0.875rem;
    font-weight: 500; transition: background 0.15s; width: 100%;
  }
  .disconnect-btn:hover { background: #1f1010; }
  .status { color: #888; font-size: 0.85rem; text-align: center; }
  .error { color: #f87171; font-size: 0.85rem; text-align: center; }
`;
const styleEl = document.createElement("style");
styleEl.textContent = css;
document.head.appendChild(styleEl);

// ─── Helpers ─────────────────────────────────────────────────────────────────
const truncate = (addr) => (addr ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : "—");

// ─── Views ───────────────────────────────────────────────────────────────────
function renderConnect(statusMsg = "") {
  // OBS-10: No built-in modal in vanilla JS — must build custom wallet picker.
  // getAvailableWalletProvidersData() returns providers from added extensions.
  const providers = getAvailableWalletProvidersData(client);

  const walletButtons = providers.map((p) => `
    <button class="wallet-btn" data-key="${p.key}">
      ${p.metadata?.iconUrl ? `<img src="${p.metadata.iconUrl}" alt="${p.metadata.displayName}" onerror="this.style.display='none'">` : ''}
      <span class="wallet-name">${p.metadata?.displayName ?? p.key}</span>
      <span class="arrow">→</span>
    </button>
  `).join("");

  document.getElementById("app").innerHTML = `
    <h1>Dynamic Quickstart</h1>
    <p class="subtitle">Choose a wallet to connect</p>
    ${statusMsg ? `<p class="status">${statusMsg}</p>` : ""}
    <div class="wallet-list">
      ${walletButtons.length ? walletButtons : '<p class="status">No wallets available. Is MetaMask installed?</p>'}
    </div>
  `;

  document.querySelectorAll(".wallet-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const key = btn.dataset.key;
      document.querySelectorAll(".wallet-btn").forEach(b => b.disabled = true);
      btn.textContent = "Connecting...";
      try {
        // OBS-11: connectWithWalletProvider returns a walletAccount (connected but not verified)
        // Must then call verifyWalletAccount to create a Dynamic user session.
        // This 2-step flow is not mentioned anywhere in the quickstart.
        const walletAccount = await connectWithWalletProvider({ walletProviderKey: key }, client);
        await verifyWalletAccount({ walletAccount }, client);
        // userChanged event will fire and re-render dashboard
      } catch (err) {
        console.error("Connection error:", err);
        renderConnect(`❌ ${err.message ?? "Connection failed"}`);
      }
    });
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
  if (user) renderDashboard();
  else renderConnect();
}}, client);

// ─── Boot ─────────────────────────────────────────────────────────────────────
if (isSignedIn(client)) {
  renderDashboard();
} else {
  renderConnect();
}
