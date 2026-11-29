
export async function onRequestGet() {
  const calendarURL =
    'https://showmytrades.com/api/public/calendar/v1?currency=USD&impact=high,medium&days=7';

  try {
    const response = await fetch(calendarURL, {
      headers: {
        Accept: 'application/json'
      }
    });

    if (!response.ok) {
      return new Response(
        JSON.stringify({
          error: 'Economic calendar provider is unavailable.'
        }),
        {
          status: 502,
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store'
          }
        }
      );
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

    return new Response(
      JSON.stringify({
        success: true,
        source: 'ShowMyTrades',
        updatedAt: new Date().toISOString(),
        events
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store'
        }
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        error: 'Could not load the economic calendar.'
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store'
        }
      }
    );
  }
}
