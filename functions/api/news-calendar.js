
export async function onRequestGet({ request, env }) {
  const reply = (data, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store'
      }
    });

  try {
    const authorization = request.headers.get("Authorization") || "";
    const accessToken = authorization.startsWith("Bearer ")
      ? authorization.slice(7)
      : "";

    if (!accessToken) {
      return reply({ error: "Please sign in to use ChartPulse." }, 401);
    }

    if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) {
      return reply({ error: "Supabase authentication is not configured." }, 500);
    }

    const authResponse = await fetch(
      `${env.SUPABASE_URL}/auth/v1/user`,
      {
        method: "GET",
        headers: {
          "apikey": env.SUPABASE_PUBLISHABLE_KEY,
          "Authorization": `Bearer ${accessToken}`
        }
      }
    );

    if (!authResponse.ok) {
      return reply({
        error: "Your session is invalid or expired. Please sign in again."
      }, 401);
    }

    const calendarURL =
      'https://showmytrades.com/api/public/calendar/v1?currency=USD&impact=high,medium&days=7';

    const response = await fetch(calendarURL, {
      headers: {
        Accept: 'application/json'
      }
    });

    if (!response.ok) {
      return reply({
        error: 'Economic calendar provider is unavailable.'
      }, 502);
    }

    const data = await response.json();

    const events = (Array.isArray(data) ? data : data.events || [])
      .filter((event) =>
        event &&
        Number.isFinite(Number(event.ts)) &&
        ['high', 'medium'].includes(
          String(event.impact || '').toLowerCase()
        )
      )
      .map((event) => ({
        id: event.id ?? null,
        ts: Number(event.ts),
        time: event.time ?? null,
        currency: event.currency ?? 'USD',
        impact: String(event.impact).toLowerCase(),
        title: event.title ?? 'Economic event',
        forecast: event.forecast ?? null,
        previous: event.previous ?? null,
        actual: event.actual ?? null,
        status: event.status ?? null,
        confidence: event.confidence ?? null
      }));

    
    return reply({
      success: true,
      source: 'ShowMyTrades',
      updatedAt: new Date().toISOString(),
      events
    });

  } catch (error) {
    console.error("News calendar error:", error);

    return reply({
      error: 'Could not load the economic calendar.'
    }, 500);
  }
}

