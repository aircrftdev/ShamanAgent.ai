const http = require("http");
const fs = require("fs/promises");
const path = require("path");

const PORT = Number(process.env.PORT || 4173);
const ROOT = __dirname;
const HERMES_AGENT_URL = process.env.HERMES_AGENT_URL || "";

let currentSession = null;

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
};

const dashboard = {
  clarityScore: 87,
  keyInsight:
    "A window of opportunity is opening. Align your action with long-term vision.",
  recommendedFocus: "Strategic Growth",
  openingMessage:
    "I am online with Hermes Agent. Ask me for clarity, direction, action steps, or a synthesis of the signals in front of you.",
  actions: [
    {
      title: "DISCOVER",
      body: "Understand the patterns before committing resources.",
    },
    {
      title: "DECIDE",
      body: "Choose the direction with the cleanest signal and strongest leverage.",
    },
    {
      title: "ACT",
      body: "Move with precision through one aligned next step.",
    },
  ],
  journey: [
    { title: "DISCOVER", body: "Understand the patterns." },
    { title: "DECIDE", body: "Choose your direction." },
    { title: "ACT", body: "Take aligned action." },
    { title: "IMPACT", body: "Create lasting results." },
  ],
  signals: [
    { title: "ANALYZE", body: "Scanning patterns and signals..." },
    { title: "SYNTHESIZE", body: "Connecting dots across systems..." },
    { title: "GUIDE", body: "Delivering clarity and direction..." },
  ],
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

function userNameFromEmail(email) {
  const [name] = String(email || "founder").split("@");
  return name
    .split(/[._-]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ") || "Founder";
}

async function callHermesAgent(prompt) {
  if (!HERMES_AGENT_URL) {
    return {
      source: "local-adapter",
      message:
        `Hermes Agent adapter received: "${prompt}". Recommended path: clarify the signal, choose one strategic action, and move with precision before expanding scope.`,
    };
  }

  const response = await fetch(HERMES_AGENT_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, session: currentSession }),
  });

  if (!response.ok) throw new Error(`Hermes Agent failed with ${response.status}`);
  return response.json();
}

async function handleApi(req, res, url) {
  if (req.method === "GET" && url.pathname === "/api/health") {
    return sendJson(res, 200, {
      ok: true,
      hermes: HERMES_AGENT_URL ? "configured" : "local-adapter",
    });
  }

  if (req.method === "POST" && url.pathname === "/api/session") {
    const { email } = await readJson(req);
    currentSession = {
      id: `session_${Date.now()}`,
      email,
      name: userNameFromEmail(email),
      createdAt: new Date().toISOString(),
    };
    return sendJson(res, 200, currentSession);
  }

  if (req.method === "GET" && url.pathname === "/api/dashboard") {
    return sendJson(res, 200, dashboard);
  }

  if (req.method === "POST" && url.pathname === "/api/hermes/message") {
    const { prompt } = await readJson(req);
    const result = await callHermesAgent(prompt);
    return sendJson(res, 200, result);
  }

  return sendJson(res, 404, { error: "Not found" });
}

async function serveStatic(req, res, url) {
  const pathname = url.pathname === "/" ? "/index.html" : url.pathname;
  const filePath = path.normalize(path.join(ROOT, pathname));

  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  try {
    const file = await fs.readFile(filePath);
    const contentType = contentTypes[path.extname(filePath)] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": contentType });
    res.end(file);
  } catch {
    const fallback = await fs.readFile(path.join(ROOT, "index.html"));
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(fallback);
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  try {
    if (url.pathname.startsWith("/api/")) {
      await handleApi(req, res, url);
    } else {
      await serveStatic(req, res, url);
    }
  } catch (error) {
    sendJson(res, 500, { error: error.message });
  }
});

server.listen(PORT, () => {
  console.log(`Shaman AI app running at http://127.0.0.1:${PORT}/`);
});
