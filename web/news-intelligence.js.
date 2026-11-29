
(() => {
  'use strict';

  const root = document.getElementById('news-intelligence-root');
  if (!root) return;

  const API_URL = '/api/news-calendar';
  const TIME_ZONE = 'Africa/Nairobi';

  let events = [];
  let refreshTimer = null;
  let countdownTimer = null;
  let loading = false;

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
        <div class="news-bias">
          News direction is not confirmed yet. Chart and actual-versus-forecast
          analysis must be checked before suggesting a BUY or SELL.
          Economic news forecasts are probabilities, not guarantees.
        </div>
      </div>

      <div class="news-meta">
        Calendar source: ShowMyTrades public economic calendar.
      </div>
    `;

    document.getElementById('news-refresh-button')
      .addEventListener('click', refresh);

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
        headers: { 'Accept': 'application/json' }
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

  function updateCountdowns() {
    document.querySelectorAll('#news-events [data-countdown]').forEach((element) => {
      const timestamp = Number(element.getAttribute('data-countdown'));
      if (Number.isFinite(timestamp)) {
        element.textContent = countdown(timestamp);
      }
    });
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
