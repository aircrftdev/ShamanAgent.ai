const state = {
  session: null,
  dashboard: null,
};

const $ = (selector) => document.querySelector(selector);

const authView = $("#authView");
const workspace = $("#workspace");
const loginForm = $("#loginForm");
const askForm = $("#askForm");
const chatLog = $("#chatLog");
const askInput = $("#askInput");

async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed: ${response.status}`);
  }

  return response.json();
}

function renderDashboard() {
  if (!state.dashboard) return;

  $("#welcomeTitle").textContent = `Welcome back, ${state.session.name}`;
  $("#clarityScore").textContent = state.dashboard.clarityScore;
  $("#keyInsight").textContent = state.dashboard.keyInsight;
  $("#recommendedFocus").textContent = state.dashboard.recommendedFocus;

  $("#actionList").innerHTML = state.dashboard.actions
    .map((action) => `<div class="action-item"><b>${action.title}</b><span>${action.body}</span></div>`)
    .join("");

  $("#journeyList").innerHTML = state.dashboard.journey
    .map((step) => `<li><b>${step.title}</b><span>${step.body}</span></li>`)
    .join("");

  $("#signalGrid").innerHTML = state.dashboard.signals
    .map((signal) => `<div class="signal-item"><b>${signal.title}</b><span>${signal.body}</span></div>`)
    .join("");

  chatLog.innerHTML = "";
  addMessage("agent", state.dashboard.openingMessage);
}

function addMessage(role, body) {
  const message = document.createElement("div");
  message.className = `message ${role}`;
  message.textContent = body;
  chatLog.append(message);
  chatLog.scrollTop = chatLog.scrollHeight;
}

async function startSession(email) {
  state.session = await api("/api/session", {
    method: "POST",
    body: JSON.stringify({ email }),
  });

  state.dashboard = await api("/api/dashboard");
  authView.classList.add("is-hidden");
  workspace.classList.remove("is-hidden");
  renderDashboard();
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = new FormData(loginForm).get("email") || "founder@shaman.ai";
  await startSession(email);
});

askForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const prompt = askInput.value.trim();
  if (!prompt) return;

  addMessage("user", prompt);
  askInput.value = "";
  addMessage("agent", "Hermes is analyzing the signal...");

  const pending = chatLog.lastElementChild;
  const result = await api("/api/hermes/message", {
    method: "POST",
    body: JSON.stringify({ prompt }),
  });
  pending.textContent = result.message;
});

$("#logoutButton").addEventListener("click", () => {
  state.session = null;
  state.dashboard = null;
  workspace.classList.add("is-hidden");
  authView.classList.remove("is-hidden");
});

document.querySelectorAll(".sidebar button[data-view]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".sidebar button").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    const target = button.dataset.view;
    const map = {
      command: ".oracle-workspace",
      insights: ".score-card",
      guidance: ".guidance-workspace",
      journey: ".journey-workspace",
    };
    const card = document.querySelector(map[target]);
    card?.scrollIntoView({ behavior: "smooth", block: "center" });
  });
});

api("/api/health").catch(() => {
  addMessage("agent", "Backend is offline. Start the Shaman server to connect Hermes Agent.");
});
