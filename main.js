import {
  createDynamicClient,
  onEvent,
  isSignedIn,
  logout,
  getWalletAccounts,
  sendEmailOTP,
  verifyOTP,
} from "@dynamic-labs-sdk/client";
import { addWaasEvmExtension } from "@dynamic-labs-sdk/evm/waas";
import {
  createWaasWalletAccounts,
  getChainsMissingWaasWalletAccounts,
} from "@dynamic-labs-sdk/client/waas";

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
  metadata: { name: "Dynamic Quickstart JS SDK", url: window.location.origin },
});

addWaasEvmExtension(client);

// ─── Styles ──────────────────────────────────────────────────────────────────
const css = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    background: #0f0f0f; color: #f0f0f0;
    min-height: 100vh; display: flex; align-items: center; justify-content: center;
  }
  #app {
    display: flex; flex-direction: column; align-items: center;
    gap: 20px; padding: 24px; width: 100%; max-width: 400px;
  }
  h1 { font-size: 1.5rem; font-weight: 600; color: #fff; letter-spacing: -0.02em; text-align: center; }
  .subtitle { color: #888; font-size: 0.9rem; text-align: center; }

  /* Form */
  .form { display: flex; flex-direction: column; gap: 12px; width: 100%; }
  .input {
    background: #1a1a1a; border: 1px solid #2a2a2a; border-radius: 10px;
    color: #f0f0f0; font-size: 0.95rem; padding: 12px 14px; width: 100%;
    outline: none; transition: border-color 0.15s;
  }
  .input:focus { border-color: #5b5bd6; }
  .input::placeholder { color: #555; }
  .btn {
    background: #5b5bd6; color: #fff; border: none; border-radius: 10px;
    padding: 13px; font-size: 0.95rem; font-weight: 600; cursor: pointer;
    transition: background 0.2s; width: 100%;
  }
  .btn:hover { background: #4747c2; }
  .btn:disabled { background: #333; color: #666; cursor: not-allowed; }
  .btn-ghost {
    background: transparent; border: none; color: #888;
    font-size: 0.85rem; cursor: pointer; padding: 4px;
    text-decoration: underline;
  }
  .btn-ghost:hover { color: #ccc; }

  /* Status */
  .status { color: #888; font-size: 0.85rem; text-align: center; }
  .error { color: #f87171; font-size: 0.85rem; text-align: center; }
  .hint { color: #666; font-size: 0.8rem; text-align: center; }

  /* Dashboard card */
  .card {
    background: #1a1a1a; border: 1px solid #2a2a2a; border-radius: 16px;
    padding: 24px; width: 100%;
    display: flex; flex-direction: column; gap: 16px;
  }
  .card-label { font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #555; }
  .card-value { font-size: 0.95rem; color: #e0e0e0; font-weight: 500; }
  .address-row {
    display: flex; align-items: center; justify-content: space-between;
    background: #111; border: 1px solid #1e1e1e; border-radius: 8px; padding: 10px 14px;
  }
  .address { font-family: monospace; font-size: 0.9rem; color: #ddd; }
  .copy-btn {
    background: #252525; border: 1px solid #333; border-radius: 6px;
    color: #aaa; cursor: pointer; padding: 4px 10px; font-size: 0.75rem;
    transition: all 0.15s; flex-shrink: 0;
  }
  .copy-btn:hover { background: #333; color: #fff; }
  .network-row { display: flex; align-items: center; gap: 10px; }
  .dot { width: 8px; height: 8px; border-radius: 50%; background: #4ade80; flex-shrink: 0; }
  .network-name { font-size: 0.9rem; color: #ccc; font-weight: 500; }
  .divider { border: none; border-top: 1px solid #1e1e1e; }
  .disconnect-btn {
    background: transparent; border: 1px solid #3a1f1f; border-radius: 8px;
    color: #f87171; cursor: pointer; padding: 10px; font-size: 0.875rem;
    font-weight: 500; transition: background 0.15s; width: 100%;
  }
  .disconnect-btn:hover { background: #1f1010; }

  /* Dynamic logo badge */
  .powered-by {
    display: flex; align-items: center; gap: 6px;
    color: #444; font-size: 0.75rem; margin-top: 4px;
  }
  .powered-by span { color: #5b5bd6; font-weight: 600; }
`;
const styleEl = document.createElement("style");
styleEl.textContent = css;
document.head.appendChild(styleEl);

// ─── Helpers ─────────────────────────────────────────────────────────────────
const truncate = (addr) => (addr ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : "—");

// ─── State ───────────────────────────────────────────────────────────────────
let otpVerification = null;

// ─── Views ───────────────────────────────────────────────────────────────────
function renderEmailStep(errorMsg = "") {
  document.getElementById("app").innerHTML = `
    <h1>Dynamic Quickstart</h1>
    <p class="subtitle">Sign in or create an account with your email</p>
    <div class="form">
      <input class="input" id="email-input" type="email" placeholder="you@example.com" autocomplete="email" />
      <button class="btn" id="send-btn">Continue</button>
      ${errorMsg ? `<p class="error">${errorMsg}</p>` : ""}
    </div>
    <p class="powered-by">Powered by <span>Dynamic</span> embedded wallets</p>
  `;

  const emailInput = document.getElementById("email-input");
  const sendBtn = document.getElementById("send-btn");

  emailInput.focus();
  emailInput.addEventListener("keydown", (e) => { if (e.key === "Enter") sendBtn.click(); });

  sendBtn.addEventListener("click", async () => {
    const email = emailInput.value.trim();
    if (!email) return;
    sendBtn.disabled = true;
    sendBtn.textContent = "Sending...";
    try {
      otpVerification = await sendEmailOTP({ email }, client);
      renderOTPStep(email);
    } catch (err) {
      console.error(err);
      renderEmailStep(err.message ?? "Failed to send code. Please try again.");
    }
  });
}

function renderOTPStep(email, errorMsg = "") {
  document.getElementById("app").innerHTML = `
    <h1>Check your email</h1>
    <p class="subtitle">We sent a 6-digit code to<br><strong>${email}</strong></p>
    <div class="form">
      <input class="input" id="otp-input" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="6" placeholder="000000" style="letter-spacing: 0.3em; font-size: 1.2rem; text-align: center;" />
      <button class="btn" id="verify-btn">Verify</button>
      ${errorMsg ? `<p class="error">${errorMsg}</p>` : ""}
      <button class="btn-ghost" id="back-btn">← Use a different email</button>
    </div>
    <p class="hint">Didn't get it? Check spam or go back and try again.</p>
  `;

  const otpInput = document.getElementById("otp-input");
  const verifyBtn = document.getElementById("verify-btn");

  otpInput.focus();
  otpInput.addEventListener("keydown", (e) => { if (e.key === "Enter") verifyBtn.click(); });

  verifyBtn.addEventListener("click", async () => {
    const otp = otpInput.value.trim();
    if (otp.length !== 6) return;
    verifyBtn.disabled = true;
    verifyBtn.textContent = "Verifying...";
    try {
      await verifyOTP({ otpVerification, verificationToken: otp }, client);
      // Create embedded wallet if missing (not automatic — must call explicitly)
      const missingChains = getChainsMissingWaasWalletAccounts(client);
      if (missingChains.length > 0) {
        await createWaasWalletAccounts({ chains: missingChains }, client);
      }
      // userChanged event fires → renderDashboard()
    } catch (err) {
      console.error(err);
      renderOTPStep(email, err.message ?? "Invalid code. Please try again.");
    }
  });

  document.getElementById("back-btn").addEventListener("click", () => {
    otpVerification = null;
    renderEmailStep();
  });
}

function renderDashboard(user) {
  const wallets = getWalletAccounts(client);
  const wallet = wallets[0];
  const address = wallet?.address ?? "";
  const network = wallet?.chain ?? "EVM";
  const email = user?.email ?? "";

  console.log("[Dynamic] wallets:", wallets, "address:", address, "user:", user);

  document.getElementById("app").innerHTML = `
    <h1>Dynamic Quickstart</h1>
    <div class="card">
      ${email ? `
        <div>
          <p class="card-label">Account</p>
          <p class="card-value">${email}</p>
        </div>
        <hr class="divider" />
      ` : ""}
      <p class="card-label">Embedded Wallet</p>
      ${address ? `
      <div class="address-row">
        <span class="address">${truncate(address)}</span>
        <button class="copy-btn" id="copy-btn">Copy</button>
      </div>
      <div class="network-row">
        <div class="dot"></div>
        <span class="network-name">${network}</span>
      </div>` : `<p class="status" id="wallet-loading">⏳ Creating your wallet...</p>`}
      <hr class="divider" />
      <button class="disconnect-btn" id="disconnect-btn">Sign Out</button>
    </div>
    <p class="powered-by">Powered by <span>Dynamic</span> embedded wallets</p>
  `;

  if (!address) return; // wallet still loading, events will re-render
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
  if (user) renderDashboard(user);
  else renderEmailStep();
}}, client);

// Re-render dashboard when embedded wallet finishes being created
onEvent({ event: "walletAccountsChanged", listener: () => {
  if (isSignedIn(client)) renderDashboard(client.user ?? {});
}}, client);

// ─── Boot ─────────────────────────────────────────────────────────────────────
if (isSignedIn(client)) {
  renderDashboard(client.user ?? {});
} else {
  renderEmailStep();
}
