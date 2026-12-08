
(() => {
  'use strict';

  const root = document.getElementById('news-intelligence-root');
  if (!root) return;

  const API_URL = '/api/news-calendar';
  const ANALYSIS_API_URL = '/api/analyze-news';
  const PRE_NEWS_API_URL = '/api/pre-news-signal';
  const TIME_ZONE = 'Africa/Nairobi';
let events = [];
let refreshTimer = null;
let countdownTimer = null;
let loading = false;
let lastAnalyzedSignature = '';
let analysisInProgress = false;

let preNewsAnalysisInProgress = false;
let lastPreNewsSignature = '';
async function getAuthHeaders() {
  const client = window.chartPulseSupabase;

  if (!client) {
    throw new Error('Authentication is not ready. Please refresh the page.');
  }

  const { data, error } = await client.auth.getSession();
  const session = data?.session;

  if (error || !session?.access_token) {
    throw new Error('Please sign in again to use ChartPulse.');
  }

  return {
    Authorization: `Bearer ${session.access_token}`
  };
}

  const escapeHTML = (value) =>
    String(value ?? '—').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[char]);

  function kenyaDate(timestamp) {
    return new Intl.DateTimeFormat('en-KE', {
      timeZone: TIME_ZONE,
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }).format(new Date(timestamp * 1000));
  }

  function countdown(timestamp) {
    const difference = timestamp * 1000 - Date.now();

    if (difference <= 0) return 'Released';

    const totalSeconds = Math.floor(difference / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (days > 0) return `${days}d ${hours}h ${minutes}m`;
    if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
    return `${minutes}m ${seconds}s`;
  }

  function render() {
    const sorted = [...events].sort((a, b) => Number(a.ts) - Number(b.ts));

    root.innerHTML = `
      <style>
        #news-intelligence-root {
          color: #f4f4f5;
          width: 100%;
        }
        .news-heading {
          color: #ff4545;
          font-size: 22px;
          font-weight: 800;
          letter-spacing: 1px;
          margin-bottom: 6px;
        }
        .news-subtitle {
          color: #a1a1aa;
          font-size: 13px;
          margin-bottom: 18px;
        }
        .news-status {
          background: #171923;
          border: 1px solid #343746;
          border-radius: 12px;
          padding: 12px;
          margin-bottom: 16px;
          font-size: 13px;
        }
        .news-event {
          background: #141722;
          border: 1px solid #303442;
          border-left: 4px solid #777;
          border-radius: 12px;
          padding: 14px;
          margin-bottom: 12px;
        }
        .news-event.high { border-left-color: #ef4444; }
        .news-event.medium { border-left-color: #f59e0b; }
        .news-event-title {
          font-weight: 750;
          font-size: 15px;
          margin: 8px 0;
        }
        .news-meta {
          color: #a1a1aa;
          font-size: 12px;
          line-height: 1.7;
        }
        .news-impact {
          font-size: 11px;
          font-weight: 800;
          letter-spacing: .6px;
        }
        .news-impact.high { color: #ff6464; }
        .news-impact.medium { color: #fbbf24; }
        .news-countdown {
          color: #ff7777;
          font-weight: 800;
          margin-top: 9px;
          font-size: 14px;
        }
        .news-bias {
          margin-top: 10px;
          padding: 9px;
          border-radius: 8px;
          background: #202332;
          color: #d4d4d8;
          font-size: 12px;
        }
        .news-refresh {
          color: #fff;
          background: #b91c1c;
          border: 0;
          border-radius: 8px;
          padding: 10px 14px;
          font-weight: 700;
          margin-top: 10px;
        }
      </style>

      <div class="news-heading">📰 NEWS INTELLIGENCE</div>
      <div class="news-subtitle">
        USD economic calendar · All event times shown in Kenya time (EAT)
      </div>

      <div class="news-status">
        <strong>MARKET NEWS MONITOR</strong><br>
        Calendar refreshes automatically every 60 seconds.
        <div id="news-last-updated" class="news-meta">Updating calendar…</div>
        <button class="news-refresh" id="news-refresh-button" type="button">
          ↻ Refresh now
        </button>
      </div>

      <div id="news-events">
        <div class="news-status">Loading economic calendar…</div>
      </div>

      
    <div class="news-status">
  <strong>AI GOLD DIRECTION</strong>

  <div id="news-next-event" class="news-bias">
    Finding next high-impact USD event...
  </div>

  
<div id="ai-gold-direction" class="news-bias">
  Waiting for economic calendar data...
</div>

<button
  class="news-refresh"
  id="ai-gold-analyze-button"
  type="button"
>
  ✨ Analyse Gold Direction
</button>

<!-- PRE-NEWS AI SIGNAL -->
<div class="news-status">
  <h3>⚡ PRE-NEWS AI SIGNAL</h3>

  <div id="pre-news-signal-output" class="news-bias">
    Waiting for upcoming high-impact USD news...
  </div>

  <button
    class="news-refresh"
    id="pre-news-signal-button"
    type="button"
  >
    ⚡ Predict Gold BUY / SELL
  </button>
</div>
</div>


      <div class="news-meta">
        Calendar source: ShowMyTrades public economic calendar.
      </div>
    `;

    const refreshButton = document.getElementById('news-refresh-button');

if (refreshButton) {
  refreshButton.addEventListener('click', refresh);
}

const aiGoldButton = document.getElementById('ai-gold-analyze-button');

if (aiGoldButton) {
  aiGoldButton.addEventListener('click', () => {
    const output = document.getElementById('ai-gold-direction');

    if (output) {
      output.textContent = 'Button click received. Starting AI analysis...';
    }

    analyzeNews(false);
  });
}

const preNewsButton = document.getElementById('pre-news-signal-button');

if (preNewsButton) {
  preNewsButton.addEventListener('click', analyzePreNews);
}

renderEvents();
}

  function renderEvents() {
    const container = document.getElementById('news-events');
    if (!container) return;

    if (!events.length) {
      container.innerHTML =
        '<div class="news-status">No USD events were returned. Try refreshing shortly.</div>';
      return;
    }

    const sorted = [...events].sort((a, b) => Number(a.ts) - Number(b.ts));

    container.innerHTML = sorted.map((event, index) => {
      const impact = String(event.impact || 'medium').toLowerCase();
      const impactClass = impact === 'high' ? 'high' : 'medium';
      const timestamp = Number(event.ts);
      const actual = event.actual || 'Pending';
      const forecast = event.forecast || 'Not available';
      const previous = event.previous || 'Not available';

      return `
        <article class="news-event ${impactClass}">
          <div class="news-impact ${impactClass}">
            ${escapeHTML(impact.toUpperCase())} IMPACT · USD
          </div>
          <div class="news-event-title">${escapeHTML(event.title)}</div>
          <div class="news-meta">
            Kenya time: ${Number.isFinite(timestamp) ? escapeHTML(kenyaDate(timestamp)) : 'Time unavailable'}<br>
            Previous: ${escapeHTML(previous)}<br>
            Forecast: ${escapeHTML(forecast)}<br>
            Actual: ${escapeHTML(actual)}
          </div>
          <div class="news-countdown" data-countdown="${escapeHTML(timestamp)}">
            ${Number.isFinite(timestamp) ? escapeHTML(countdown(timestamp)) : 'Time unavailable'}
          </div>
        </article>
      `;
    }).join('');
  }

async function analyzeNews(automatic = false) {
  const output = document.getElementById('ai-gold-direction');
  const button = document.getElementById('ai-gold-analyze-button');

  if (!output || !button || analysisInProgress) return;

  const releasedEvents = events.filter(event =>
    event.actual != null &&
    String(event.actual).trim() !== '' &&
    String(event.actual).toLowerCase() !== 'pending' &&
    event.forecast != null &&
    String(event.forecast).trim() !== '' &&
    String(event.forecast).toLowerCase() !== 'pending' &&
    String(event.forecast).toLowerCase() !== 'not available'
  );

  const signature = JSON.stringify(
    releasedEvents.map(event => ({
      title: event.title,
      actual: event.actual,
      forecast: event.forecast,
      previous: event.previous
    }))
  );

  if (automatic && (!releasedEvents.length || signature === lastAnalyzedSignature)) {
    return;
  }

  analysisInProgress = true;
  button.disabled = true;

  if (!automatic) {
    button.textContent = 'Analysing economic news...';
  }

  output.textContent = 'ChartPulse AI is checking released USD news against forecasts...';

  try {
   const response = await fetch(ANALYSIS_API_URL, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    ...(await getAuthHeaders())
  },
  body: JSON.stringify({ events })
});       

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'News analysis failed.');
    }

    const drivers = Array.isArray(data.drivers)
      ? data.drivers.map(item => `
          <div class="news-bias">
            <strong>${escapeHTML(item.event)}</strong><br>
            Surprise: ${escapeHTML(item.surprise)}<br>
            Impact: ${escapeHTML(item.impact)}
          </div>
        `).join('')
      : '';

    output.innerHTML = `
      <div><strong>USD DIRECTION:</strong> ${escapeHTML(data.usdBias)}</div>
      <div><strong>GOLD DIRECTION:</strong> ${escapeHTML(data.goldBias)}</div>
      <div><strong>CONFIDENCE:</strong> ${escapeHTML(data.confidence)}</div>

      <div class="news-bias">
        <strong>AI ANALYSIS</strong><br>
        ${escapeHTML(data.summary)}
      </div>

      ${drivers}

      <div class="news-bias">
        <strong>UPCOMING EVENT RISK</strong><br>
        ${escapeHTML(data.upcomingRisk || 'Check the economic calendar for upcoming releases.')}
      </div>

      <div class="news-bias">
        <strong>CHART CONFIRMATION</strong><br>
        ${escapeHTML(data.chartConfirmation)}
      </div>

      <div class="news-meta">
        ${escapeHTML(data.disclaimer || 'News analysis is not a trade signal.')}
      </div>
    `;

    if (releasedEvents.length) {
      lastAnalyzedSignature = signature;
    }

  } catch (error) {
    output.textContent = 'AI analysis unavailable: ' + error.message;
  } finally {
    analysisInProgress = false;
    button.disabled = false;
    button.textContent = '✨ Analyse Gold Direction';
  }
}
async function analyzePreNews() {
  const output = document.getElementById('pre-news-signal-output');
  const button = document.getElementById('pre-news-signal-button');

  if (!output || !button || preNewsAnalysisInProgress) return;

  preNewsAnalysisInProgress = true;
  button.disabled = true;
  button.textContent = 'Analysing upcoming news...';
  output.textContent = 'ChartPulse AI is predicting the possible Gold direction...';

  try {
    const response = await fetch(PRE_NEWS_API_URL, {
      method: 'POST',
      headers: {
  'Content-Type': 'application/json',
  'Accept': 'application/json',
  ...(await getAuthHeaders())
},
      body: JSON.stringify({ events })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Pre-news prediction failed.');
    }

    if (!data.signalAvailable) {
      output.innerHTML = `
        <strong>NO RELIABLE DIRECTIONAL SIGNAL</strong>
        <div>${escapeHTML(data.event || 'Upcoming USD news')}</div>
        <div>Confidence: LOW</div>
        <div>${escapeHTML(data.reason || '')}</div>
        <div>${escapeHTML(data.risk || '')}</div>
      `;
      return;
    }

    if (!['BUY', 'SELL'].includes(data.signal)) {
      throw new Error('Invalid BUY/SELL prediction.');
    }

    const signalColor = data.signal === 'BUY' ? '#16a34a' : '#dc2626';

    output.innerHTML = `
      <div style="font-size:26px;font-weight:900;color:${signalColor};">
        XAUUSD ${escapeHTML(data.signal)}
      </div>

      <div><strong>PRE-NEWS PREDICTION</strong></div>
      <div>Upcoming event: ${escapeHTML(data.event)}</div>
      <div>Confidence: ${escapeHTML(data.confidence)}</div>
      <div>USD outlook: ${escapeHTML(data.usdOutlook)}</div>

      <div class="news-bias">
        <strong>WHY THIS DIRECTION?</strong><br>
        ${escapeHTML(data.reason)}
      </div>

      <div class="news-bias">
        <strong>RISK / INVALIDATION</strong><br>
        ${escapeHTML(data.risk)}
      </div>

      <div class="news-meta">
        ${escapeHTML(data.disclaimer)}
      </div>
    `;

  } catch (error) {
    output.textContent = 'Pre-news AI unavailable: ' + error.message;
  } finally {
    preNewsAnalysisInProgress = false;
    button.disabled = false;
    button.textContent = '⚡ Predict Gold BUY / SELL';
  }
}
  async function refresh() {
    if (loading) return;
    loading = true;

    const container = document.getElementById('news-events');
    if (container && !events.length) {
      container.innerHTML =
        '<div class="news-status">Loading economic calendar…</div>';
    }

    try {
      const response = await fetch(API_URL, {
  method: 'GET',
  cache: 'no-store',
  headers: {
    'Accept': 'application/json',
    ...(await getAuthHeaders())
  }
});

if (!response.ok) {
        throw new Error(`Calendar request failed (${response.status})`);
      }

      const data = await response.json();
      const received = Array.isArray(data) ? data : data.events;

      if (!Array.isArray(received)) {
        throw new Error('Calendar response format was unexpected.');
      }

      events = received.filter((event) =>
        event &&
        Number.isFinite(Number(event.ts)) &&
        ['high', 'medium'].includes(String(event.impact).toLowerCase())
      );

      renderEvents();
renderNextEvent();
analyzeNews(true);
      const updated = document.getElementById('news-last-updated');
      if (updated) {
        updated.textContent = `Last updated: ${new Date().toLocaleTimeString('en-KE', {
          timeZone: TIME_ZONE
        })} EAT`;
      }
    } catch (error) {
      if (container) {
        container.innerHTML = `
          <div class="news-status">
            Calendar temporarily unavailable.<br>
            ${escapeHTML(error.message)}
          </div>
        `;
      }
    } finally {
      loading = false;
    }
  }
  function renderNextEvent() {
    const output = document.getElementById('news-next-event');
    if (!output) return;

    const now = Math.floor(Date.now() / 1000);

    const nextEvent = events
      .filter(event =>
        String(event.impact).toLowerCase() === 'high' &&
        Number(event.ts) > now
      )
      .sort((a, b) => Number(a.ts) - Number(b.ts))[0];

    if (!nextEvent) {
      output.textContent = 'No upcoming high-impact USD event found in the calendar.';
      return;
    }

    output.innerHTML = `
      <strong>NEXT HIGH-IMPACT USD EVENT</strong><br>
      ${escapeHTML(nextEvent.title)}<br>
      Kenya time: ${escapeHTML(kenyaDate(Number(nextEvent.ts)))}<br>
      Countdown: ${escapeHTML(countdown(Number(nextEvent.ts)))}
    `;
  }
  function updateCountdowns() {
  document.querySelectorAll('#news-events [data-countdown]').forEach((element) => {
    const timestamp = Number(element.getAttribute('data-countdown'));
    if (Number.isFinite(timestamp)) {
      element.textContent = countdown(timestamp);
    }
  });

  renderNextEvent();
}

  function start() {
    if (!refreshTimer) {
      refreshTimer = window.setInterval(refresh, 60000);
    }
    if (!countdownTimer) {
      countdownTimer = window.setInterval(updateCountdowns, 1000);
    }
    refresh();
  }

  render();
  start();

  window.ChartPulseNews = {
    refresh,
    start
  };
})();
