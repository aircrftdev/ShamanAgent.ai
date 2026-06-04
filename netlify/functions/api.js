const HERMES_AGENT_URL = process.env.HERMES_AGENT_URL || "";

let currentSession = null;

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

function json(statusCode, body) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(body),
  };
}

function userNameFromEmail(email) {
  const [name] = String(email || "founder").split("@");
  return (
    name
      .split(/[._-]/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ") || "Founder"
  );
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

  if (!response.ok) {
    throw new Error(`Hermes Agent failed with ${response.status}`);
  }

  return response.json();
}

exports.handler = async (event) => {
  const path = event.path.replace(/^\/api\/?/, "");
  const method = event.httpMethod;

  try {
    if (method === "GET" && path === "health") {
      return json(200, {
        ok: true,
        hermes: HERMES_AGENT_URL ? "configured" : "local-adapter",
      });
    }

    if (method === "POST" && path === "session") {
      const { email } = JSON.parse(event.body || "{}");
      currentSession = {
        id: `session_${Date.now()}`,
        email,
        name: userNameFromEmail(email),
        createdAt: new Date().toISOString(),
      };
      return json(200, currentSession);
    }

    if (method === "GET" && path === "dashboard") {
      return json(200, dashboard);
    }

    if (method === "POST" && path === "hermes/message") {
      const { prompt } = JSON.parse(event.body || "{}");
      return json(200, await callHermesAgent(prompt));
    }

    return json(404, { error: "Not found" });
  } catch (error) {
    return json(500, { error: error.message });
  }
};
