
(() => {
  const panel = document.createElement("section");
  panel.id = "chartpulse-ai-panel";

  panel.innerHTML = `
    <style>
#chartpulse-ai-panel {
  margin:20px 0;
  padding:20px;
  border:1px solid #303b50;
  border-radius:18px;
  background:#111827;
  color:#f8fafc;
  font-family:Arial,sans-serif;
}

#chartpulse-ai-panel h2 {margin-top:0}

#chartpulse-ai-panel label {
  display:block;
  margin:12px 0 6px;
}

#chartpulse-ai-panel select,
#chartpulse-ai-panel button {
  padding:12px;
  border-radius:9px;
  border:1px solid #475569;
  background:#1e293b;
  color:white;
  width:100%;
  box-sizing:border-box;
}

#chartpulse-ai-panel button {cursor:pointer;margin-top:14px}
#chartpulse-ai-panel button:disabled {opacity:.5}

.cp-card {
  background:#1e293b;
  border:1px solid #334155;
  border-radius:12px;
  padding:14px;
  margin-top:12px;
}

.cp-grid {
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:10px;
}

.cp-control-grid {
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:12px;
  margin:18px 0;
}

.cp-control,
.cp-upload {min-width:0}

.cp-control label,
.cp-upload label {
  display:block;
  margin-bottom:9px;
  color:#ff7182;
  font-weight:800;
  font-size:12px;
  letter-spacing:1px;
}

.cp-control select {
  min-height:50px;
}

.cp-upload {
  margin:16px 0;
}

.cp-upload input {
  width:100%;
  min-height:50px;
}

.cp-value {font-size:20px;font-weight:bold;margin-top:7px}
.cp-muted {color:#94a3b8;font-size:12px}
.cp-signal {font-size:25px;font-weight:bold}
.cp-buy {color:#4ade80}
.cp-sell {color:#fb7185}
.cp-wait {color:#fbbf24}
.cp-history-item {padding:10px;border-bottom:1px solid #334155}
#cp-result {margin-top:15px}
#cp-preview {max-width:100%;border-radius:10px;margin-top:12px}

@media (max-width:360px) {
  .cp-control-grid {gap:8px}
}
</style>

    <div style="display:flex;align-items:center;gap:14px;margin-bottom:20px;padding:14px;background:#0b1425;border:1px solid #2563eb;border-radius:15px;">
  <img src="/IMG_3077.png" alt="ChartPulse AI Robot"
    style="width:75px;height:75px;object-fit:cover;border-radius:12px;box-shadow:0 0 18px #168bff;">
  <div>
    <h2 style="margin:0;color:#38bdf8;letter-spacing:2px;">CHARTPULSE AI</h2>
    <p style="margin:7px 0 0;color:#bfdbfe;font-size:13px;">Your AI Trading Intelligence</p>
  </div>
</div>

<p>Upload a trading chart for AI analysis.</p>

   <div class="cp-control-grid">
  <div class="cp-control">
    <label for="cp-symbol">📊 MARKET</label>
    <select id="cp-symbol">
      <option>XAUUSD</option>
      <option>EURUSD</option>
      <option>GBPUSD</option>
      <option>USDJPY</option>
      <option>BTCUSD</option>
    </select>
  </div>

  <div class="cp-control">
    <label for="cp-timeframe">⏱ TIMEFRAME</label>
    <select id="cp-timeframe">
      <option>M5</option>
      <option selected>M15</option>
      <option>M30</option>
      <option>H1</option>
      <option>H4</option>
      <option>D1</option>
    </select>
  </div>
</div>

<div class="cp-upload">
  <label for="cp-image">🖼 CHART SCREENSHOT</label>
  <input id="cp-image" type="file"
    accept="image/png,image/jpeg,image/webp">
</div>

<img id="cp-preview" alt="Chart preview" hidden>

<button id="cp-analyze" type="button">
  ✦ ANALYZE CHART WITH AI
</button>

    <p id="cp-status" role="status">Ready for analysis.</p>
    <div id="cp-result"></div>

    <div class="cp-card">
      <h3>Analysis History</h3>
      <div id="cp-history"></div>
      <button id="cp-clear" type="button">Clear history</button>
    </div>
    
    <div class="cp-card" id="cp-tracker">
      <h3>ChartPulse Performance Tracker</h3>
      <p class="cp-muted">Track your actual trading results.</p>

      <div class="cp-grid">
        <div class="cp-card">
          <div class="cp-muted">TOTAL TRADES</div>
          <div class="cp-value" id="cp-total">0</div>
        </div>
        <div class="cp-card">
          <div class="cp-muted">WINS</div>
          <div class="cp-value" id="cp-wins">0</div>
        </div>
        <div class="cp-card">
          <div class="cp-muted">LOSSES</div>
          <div class="cp-value" id="cp-losses">0</div>
        </div>
        <div class="cp-card">
          <div class="cp-muted">WIN RATE</div>
          <div class="cp-value" id="cp-winrate">0%</div>
        </div>
      </div>

      <h3>Trade Records</h3>
      <div id="cp-tracker-history">No trades recorded yet.</div>
    </div>

    <p class="cp-muted">
      Screenshot-based AI interpretation only.
      Not financial advice or live market data.
    </p>
  `;

  const mount = () => {
  if (document.getElementById(panel.id)) return;
  document.body.appendChild(panel);

  const splash = document.createElement("div");
  splash.id = "cp-splash";

  splash.innerHTML = `
    <style>
      #cp-splash {
        position:fixed;
        inset:0;
        z-index:999999;
        background:radial-gradient(circle at center,#102b50,#020817 75%);
        display:flex;
        flex-direction:column;
        align-items:center;
        justify-content:center;
        color:white;
        font-family:Arial,sans-serif;
        text-align:center;
        opacity:1;
        transition:opacity .7s ease;
      }
      #cp-splash img {
        width:220px;
        max-width:75%;
        border-radius:24px;
        box-shadow:0 0 35px #168bff;
        animation:cp-glow 2s infinite alternate;
      }
      #cp-splash h1 {
        margin:25px 0 8px;
        letter-spacing:4px;
        color:#38bdf8;
      }
      #cp-splash p {
        color:#bfdbfe;
        font-size:13px;
        letter-spacing:1px;
      }
      #cp-splash.cp-splash-hide {
        opacity:0;
        pointer-events:none;
      }
      @keyframes cp-glow {
        from {filter:brightness(.85);}
        to {filter:brightness(1.25);}
      }
    </style>
    <img src="/IMG_3077.png" alt="ChartPulse AI Robot">
    <h1>CHARTPULSE AI</h1>
    <p>INITIALIZING AI MARKET INTELLIGENCE...</p>
  `;

  document.body.appendChild(splash);

  setTimeout(() => {
    splash.classList.add("cp-splash-hide");
    setTimeout(() => splash.remove(), 750);
  }, 5000);
};

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }

  const $ = id => panel.querySelector("#" + id);
  const status = $("cp-status");
  const result = $("cp-result");
  const button = $("cp-analyze");
  const preview = $("cp-preview");
  const HISTORY_KEY = "chartpulse_ai_history_v1";
  const TRACKER_KEY = "chartpulse_performance_v1";
  let imageDataUrl = "";
let analysisTimer = null;
let analysisSeconds = 0;
  function getHistory() {
    try {
      return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    } catch {
      return [];
    }
  }

  function saveHistory(item) {
    try {
      const history = getHistory();
      history.unshift(item);
      localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify(history.slice(0, 20))
      );
      renderHistory();
    } catch {
      status.textContent += " History could not be saved.";
    }
  }

  function renderHistory() {
    const history = getHistory();
    const area = $("cp-history");
    area.replaceChildren();

    if (!history.length) {
      area.textContent = "No saved analyses yet.";
      return;
    }

    history.forEach(item => {
      const entry = document.createElement("div");
      entry.className = "cp-history-item";

      const heading = document.createElement("strong");
      heading.textContent =
        `${item.symbol} · ${item.timeframe} · ${item.decision}`;

      const date = document.createElement("div");
      date.className = "cp-muted";
      date.textContent = item.date;

      entry.append(heading, date);
      area.appendChild(entry);
    });
  }
  
  function getTrades() {
    try {
      return JSON.parse(localStorage.getItem(TRACKER_KEY) || "[]");
    } catch {
      return [];
    }
  }

  function saveTrade(trade) {
    const trades = getTrades();
    trades.unshift(trade);
    localStorage.setItem(TRACKER_KEY, JSON.stringify(trades));
    renderTracker();
  }

  function renderTracker() {
    const trades = getTrades();
    const wins = trades.filter(t => t.outcome === "WIN").length;
    const losses = trades.filter(t => t.outcome === "LOSS").length;
    const closed = wins + losses;
    const winRate = closed ? Math.round(wins / closed * 100) : 0;

    $("cp-total").textContent = trades.length;
    $("cp-wins").textContent = wins;
    $("cp-losses").textContent = losses;
    $("cp-winrate").textContent = winRate + "%";

    const area = $("cp-tracker-history");
    area.replaceChildren();

    if (!trades.length) {
      area.textContent = "No trades recorded yet.";
      return;
    }

    trades.forEach(trade => {
      const entry = document.createElement("div");
      entry.className = "cp-history-item";

      const heading = document.createElement("strong");
      heading.textContent =
        `${trade.symbol} · ${trade.timeframe} · ${trade.decision}`;

      const details = document.createElement("p");
      details.className = "cp-muted";
      details.textContent =
        `Entry: ${trade.entry} · Stop: ${trade.stopLoss} · ${trade.date}`;

      const outcome = document.createElement("p");
      outcome.textContent = "Result: " + (trade.outcome || "PENDING");

      entry.append(heading, details, outcome);

      if (!trade.outcome) {
        ["WIN", "LOSS", "BREAKEVEN"].forEach(value => {
          const action = document.createElement("button");
          action.type = "button";
          action.textContent = value;
          action.style.width = "auto";
          action.style.marginRight = "6px";

          action.addEventListener("click", () => {
            const updated = getTrades();
            const found = updated.find(t => t.id === trade.id);

            if (!found || found.outcome) return;

            found.outcome = value;
            localStorage.setItem(TRACKER_KEY, JSON.stringify(updated));
            renderTracker();
          });

          entry.appendChild(action);
        });
      }

      area.appendChild(entry);
    });
  }

  function addCard(title, value) {
    const card = document.createElement("div");
    card.className = "cp-card";

    const heading = document.createElement("div");
    heading.className = "cp-muted";
    heading.textContent = title;

    const content = document.createElement("div");
    content.className = "cp-value";
    content.textContent = value ?? "N/A";

    card.append(heading, content);
    return card;
  }

  function showAnalysis(data, symbol, timeframe) {
    result.replaceChildren();

    const signal = data.signal;
    if (!signal) {
      const message = document.createElement("p");
      message.textContent = data.analysis || "No analysis received.";
      result.appendChild(message);
      return;
    }
    
// DISPLAY INDEPENDENT MARKET DIRECTION
const directionalBias = ["BUY", "SELL", "NEUTRAL"].includes(data.directionalBias)
  ? data.directionalBias
  : ["BUY", "SELL", "NEUTRAL"].includes(signal.directionalBias)
    ? signal.directionalBias
    : "NEUTRAL";

const biasCard = document.createElement("div");
biasCard.className = "cp-card";

const biasHeading = document.createElement("div");
biasHeading.className = "cp-muted";
biasHeading.textContent = "AI MARKET DIRECTION";

const biasValue = document.createElement("div");
biasValue.className = "cp-signal";
biasValue.style.color =
  directionalBias === "BUY" ? "#4ade80" :
  directionalBias === "SELL" ? "#fb7185" : "#fbbf24";

biasValue.textContent =
  directionalBias === "BUY" ? "BULLISH BIAS — BUY" :
  directionalBias === "SELL" ? "BEARISH BIAS — SELL" :
  "NEUTRAL — NO CLEAR DIRECTION";

biasCard.append(biasHeading, biasValue);
result.appendChild(biasCard);

const early = data.earlyOpportunity;

if (
  early &&
  ["BUY", "SELL"].includes(early.direction) &&
  typeof early.score === "number" &&
  early.score >= 6
) {
  const watch = document.createElement("div");
  watch.className = "cp-card";
  watch.style.cssText =
    "margin:16px 0;border:1px solid #d97706;background:#29200f;color:#fff;";

  const heading = document.createElement("h3");
  heading.textContent = "EARLY " + early.direction + " OPPORTUNITY";
  heading.style.color =
    early.direction === "BUY" ? "#4ade80" : "#fb7185";

  const warning = document.createElement("p");
  warning.textContent =
    "PROVISIONAL SETUP — NOT A CONFIRMED TRADE";
  warning.style.color = "#fbbf24";
  warning.style.fontWeight = "bold";

  const score = document.createElement("p");
  score.textContent = "Directional score: " + early.score + "/10";

  const zone = document.createElement("p");
  zone.textContent = "Entry zone: " + early.priceZone;

  const levels = document.createElement("div");
  levels.className = "cp-grid";

  levels.append(
    addCard("PROVISIONAL ENTRY", early.entry),
    addCard("PROVISIONAL STOP LOSS", early.stopLoss),
    addCard("PROVISIONAL TP1", early.takeProfits?.[0]),
    addCard("PROVISIONAL TP2", early.takeProfits?.[1]),
    addCard("PROVISIONAL TP3", early.takeProfits?.[2])
  );

  const trigger = document.createElement("p");
  trigger.textContent = "Action trigger: " + early.trigger;

  const confirmation = document.createElement("p");
  confirmation.textContent =
    "Further confirmation: " + early.confirmationNeeded;

  const invalidation = document.createElement("p");
  invalidation.textContent =
    "Setup invalidation: " + early.invalidation;

  watch.append(
    heading,
    warning,
    score,
    zone,
    levels,
    trigger,
    confirmation,
    invalidation
  );

  result.appendChild(watch);
}

    const decision = ["BUY", "SELL", "WAIT"].includes(signal.decision)
      ? signal.decision : "WAIT";

    const banner = document.createElement("div");
    banner.className = "cp-card";

    const title = document.createElement("div");
    title.className = "cp-muted";
    title.textContent = `${symbol} · ${timeframe} · TRADE SIGNAL`;

    const value = document.createElement("div");
    value.className = "cp-signal " +
      (decision === "BUY" ? "cp-buy" :
       decision === "SELL" ? "cp-sell" : "cp-wait");
    value.textContent = decision;

    banner.append(title, value);
    result.appendChild(banner);

    const prices = document.createElement("div");
    prices.className = "cp-grid";

    prices.append(
      addCard("ENTRY", signal.entry),
      addCard("STOP LOSS", signal.stopLoss),
      addCard("TAKE PROFIT 1", signal.takeProfits?.[0]),
      addCard("TAKE PROFIT 2", signal.takeProfits?.[1]),
      addCard("TAKE PROFIT 3", signal.takeProfits?.[2]),
      addCard("CONFIDENCE", signal.confidence)
    );

    result.appendChild(prices);
    const confidenceText = String(signal.confidence || "LOW").toUpperCase();
    const confidenceScore =
      confidenceText.includes("HIGH") ? 90 :
      confidenceText.includes("MEDIUM") ? 60 : 30;

    const meter = document.createElement("div");
    meter.className = "cp-card";

    const meterTitle = document.createElement("strong");
    meterTitle.textContent = "AI CONFIDENCE METER";

    const meterTrack = document.createElement("div");
    meterTrack.style.cssText =
      "height:12px;background:#334155;border-radius:20px;margin-top:12px;overflow:hidden;";

    const meterFill = document.createElement("div");
    meterFill.style.cssText =
      `height:100%;width:${confidenceScore}%;background:#fbbf24;border-radius:20px;`;

    const meterLabel = document.createElement("p");
    meterLabel.textContent = `AI confidence: ${confidenceText}`;

const meterNote = document.createElement("p");
meterNote.className = "cp-muted";
meterNote.textContent =
  "Confidence is an AI assessment, not a verified win probability.";

    meterTrack.appendChild(meterFill);
    meter.append(meterTitle, meterTrack, meterLabel, meterNote);
    result.appendChild(meter);
      const card = document.createElement("div");
      card.className = "cp-card";
    [
      ["MARKET STRUCTURE", signal.marketStructure],
      ["SUPPORT & RESISTANCE", signal.supportResistance],
      ["REASONING", signal.reasoning],
      ["WHAT TO WAIT FOR", signal.whatToWaitFor],
      ["INVALIDATION", signal.invalidation],
      ["DATA QUALITY", signal.dataQuality]
    ].forEach(([heading, content]) => {
      const h = document.createElement("strong");
      h.textContent = heading;

      const p = document.createElement("p");
      p.textContent = content || "Not provided.";

      card.append(h, p);
      result.appendChild(card);
    });

    const disclaimer = document.createElement("p");
    disclaimer.className = "cp-muted";
    disclaimer.textContent = data.disclaimer ||
      "Screenshot-based AI interpretation. Not financial advice.";
    result.appendChild(disclaimer);

        saveHistory({
      symbol,
      timeframe,
      decision,
      date: new Date().toLocaleString()
    });

    if (decision === "BUY" || decision === "SELL") {
      
      saveTrade({
        id: Date.now().toString(),
        symbol,
        timeframe,
        decision,
        entry: signal.entry,
        stopLoss: signal.stopLoss,
        takeProfits: signal.takeProfits || [],
        date: new Date().toLocaleString(),
        outcome: null
      });
        }
  }

  
  $("cp-image").addEventListener("change", () => {
    const file = $("cp-image").files[0];
    imageDataUrl = "";
    preview.hidden = true;
    result.replaceChildren();

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      status.textContent = "Choose a JPG, PNG, or WebP image.";
      $("cp-image").value = "";
      return;
    }

    if (file.size > 6 * 1024 * 1024) {
      status.textContent = "Image must be under 6 MB.";
      $("cp-image").value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      imageDataUrl = reader.result;
      preview.src = imageDataUrl;
      preview.hidden = false;
      status.textContent = "Chart ready for analysis.";
    };

    reader.onerror = () => {
      status.textContent = "Could not read the image.";
    };

    reader.readAsDataURL(file);
  });

  button.addEventListener("click", async () => {
    if (!imageDataUrl) {
      status.textContent = "Please upload a chart screenshot first.";
      return;
    }

    button.disabled = true;
    status.textContent = "Analyzing your chart. Please wait...";
    result.replaceChildren();
analysisSeconds = 0;

clearInterval(analysisTimer);

analysisTimer = setInterval(() => {
  analysisSeconds++;

  status.textContent = analysisSeconds >= 15
  ? `Still waiting... The AI service may be busy. Please keep this page open. (${analysisSeconds}s)`
  : `Analyzing your chart... ${analysisSeconds}s elapsed. Please wait.`;
}, 1000);
    const symbol = $("cp-symbol").value;
    const timeframe = $("cp-timeframe").value;

    try {
     const { data: { session }, error: sessionError } =
  await window.chartPulseSupabase.auth.getSession();

if (sessionError || !session) {
  throw new Error("Please sign in before analysing a chart.");
}

const response = await fetch("/api/analyze-chart", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${session.access_token}`
  },
  body: JSON.stringify({
    imageDataUrl,
    symbol,
    timeframe
  })
});

      const responseText = await response.text();
let data;

try {
  data = JSON.parse(responseText);
} catch {
  if (response.status === 524) {
    throw new Error(
      "Analysis timed out. Please try a smaller chart screenshot."
    );
  }

  throw new Error(
    `Server error (HTTP ${response.status}). Please try again.`
  );
}

      if (!response.ok) {
        throw new Error(data.error || "Analysis failed.");
      }

      showAnalysis(data, symbol, timeframe);
      status.textContent = "Analysis complete.";
   } catch (error) {
  status.textContent = error.message ||
    "Analysis failed. Please try again in a moment.";

  result.replaceChildren();

  const errorCard = document.createElement("div");
  errorCard.className = "cp-card";
  errorCard.textContent =
    "If the AI service is busy, wait a little and try again with your chart screenshot.";

  result.appendChild(errorCard);
}
     finally {
  clearInterval(analysisTimer);
  analysisTimer = null;
  button.disabled = false;
}
  });

  $("cp-clear").addEventListener("click", () => {
    if (!confirm("Clear all saved AI analysis history?")) return;
    localStorage.removeItem(HISTORY_KEY);
    renderHistory();
  });

  renderHistory();
  renderTracker();
})();
