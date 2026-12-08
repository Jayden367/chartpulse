
export async function onRequestPost({ request, env }) {
  const reply = (data, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json" }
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
      return reply({ error: "Your session is invalid or expired. Please sign in again." }, 401);
    }

    if (!env.GEMINI_API_KEY) {
      return reply({ error: "Gemini API key is missing." }, 500);
    }

    const body = await request.json();

    if (!Array.isArray(body.events)) {
      return reply({ error: "A valid events list is required." }, 400);
    }

    const clean = (value, max = 120) =>
      String(value ?? "").trim().slice(0, max);

        const now = Math.floor(Date.now() / 1000);

    const upcomingEvents = body.events
      .slice(0, 50)
      .map(event => ({
        title: clean(event.title),
        impact: clean(event.impact, 20).toLowerCase(),
        forecast: clean(event.forecast),
        previous: clean(event.previous),
        ts: Number(event.ts)
      }))
      .filter(event =>
        event.title &&
        Number.isFinite(event.ts) &&
        event.ts > now &&
        event.impact === "high" &&
        event.forecast &&
        !["pending", "n/a", "na", "not available", "-", "—"]
          .includes(event.forecast.toLowerCase())
      )
      .sort((a, b) => a.ts - b.ts)
      .slice(0, 1);

    if (!upcomingEvents.length) {
      return reply({
        error: "No upcoming high-impact USD event with a usable forecast is available. No prediction has been issued."
      }, 422);
    }

   
const prompt = `
You are ChartPulse PRE-NEWS AI, specializing exclusively in
predicting the possible direction of XAUUSD before high-impact
US economic news releases.

IMPORTANT:
Analyse ONLY the single upcoming event supplied below.
Do not combine it with other events from the week.
Do not produce a weekly or multi-event market outlook.

UPCOMING EVENT:
${JSON.stringify(upcomingEvents[0])}


ANALYSIS RULES:

1. Analyse the specific event type, forecast, previous result
   and likely implications for Federal Reserve policy.

2. Interpret economic indicators using their correct
   economic thresholds and definitions.

3. For PMI indicators:
   - Above 50 means economic expansion.
   - Below 50 means economic contraction.
   - A lower reading that remains above 50 means
     expansion is continuing at a slower pace.
   - A higher reading above 50 means expansion is
     accelerating.

4. Compare the forecast with the previous reading,
   but never confuse a slowdown with a contraction.

5. Stronger-than-expected economic conditions may support USD
   and pressure GOLD. Weaker conditions may weaken USD and
   support GOLD. This relationship is not guaranteed.

6. Consider inflation, employment, growth and monetary policy
   implications according to the specific event.

7. Do not assume every higher forecast is USD-positive.
   Interpret the indicator in its economic context.

8. Do not invent actual results. The event has not happened yet.

9. Do not claim certainty about the market's reaction.

10. Compare possible bullish and bearish Gold scenarios.

11. Issue BUY only when evidence sufficiently favours a rise
    in XAUUSD.

12. Issue SELL only when evidence sufficiently favours a fall
    in XAUUSD.

13. If evidence is insufficient or conflicting, set
    "signalAvailable" to false. Never force a signal.

14. Issue BUY or SELL ONLY when confidence is HIGH
    and the evidence strongly supports that direction.

15. If confidence is MEDIUM or LOW, set
    "signalAvailable" to false and "signal" to null.

16. Never lower the HIGH confidence requirement
    to produce more trading signals.


Return ONLY valid JSON in this exact structure:

{
  "signalAvailable": true,
  "signal": "BUY or SELL",
  "confidence": "HIGH",
  "event": "Name of the upcoming event",
  "eventTime": "Event timestamp in seconds",
  "usdOutlook": "Expected USD outlook",
  "reason": "Explain why this direction is favoured",
  "risk": "Explain what could invalidate the prediction",
  "disclaimer": "Pre-news prediction only. Actual results and market reaction may differ."
}

If there is insufficient evidence, return:
{
  "signalAvailable": false,
  "signal": null,
  "confidence": "LOW",
  "event": "Name of the event",
  "eventTime": "Event timestamp in seconds",
  "usdOutlook": "UNCERTAIN",
  "reason": "Insufficient evidence for a directional prediction.",
  "risk": "News volatility can cause sudden movement in either direction.",
  "disclaimer": "No trade signal has been issued."
}

Do not include Markdown or text outside the JSON.
`;


    const models = [
      "gemini-3.5-flash-lite",
      "gemini-3.8-flash"
    ];

    let response = null;
    let result = null;

    for (const model of models) {
      try {
        response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=` +
            encodeURIComponent(env.GEMINI_API_KEY),
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            signal: AbortSignal.timeout(25000),
            body: JSON.stringify({
              contents: [{
                parts: [{ text: prompt }]
              }],
              generationConfig: {
                responseMimeType: "application/json",
                temperature: 0.2
              }
            })
          }
        );

        const responseText = await response.text();

        try {
          result = JSON.parse(responseText);
        } catch {
          result = { error: { message: responseText } };
        }

        if (response.ok) break;

      } catch (error) {
        result = {
          error: {
            message: error.message || "Gemini request failed."
          }
        };
        response = null;
      }

      if (response?.ok) break;
    }

    if (!response?.ok) {
      return reply({
        error: result?.error?.message || "Pre-news prediction failed."
      }, 502);
    }

    const text = result.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!text) {
      return reply({ error: "Gemini returned no prediction." }, 502);
    }

    const analysis = JSON.parse(text);

    if (
      typeof analysis.signalAvailable !== "boolean" ||
      !["BUY", "SELL"].includes(analysis.signal) &&
        analysis.signalAvailable ||
      analysis.signalAvailable && !["LOW", "MEDIUM", "HIGH"].includes(analysis.confidence) ||
      typeof analysis.event !== "string" ||
      typeof analysis.reason !== "string" ||
      typeof analysis.risk !== "string" ||
      typeof analysis.disclaimer !== "string"
    ) {
      return reply({
        error: "Gemini returned an invalid pre-news prediction."
      }, 502);
    }

    if (
  !analysis.signalAvailable ||
  analysis.confidence !== "HIGH"
) {
  analysis.signalAvailable = false;
  analysis.signal = null;
  analysis.confidence = "LOW";
}

    return reply({
      status: "analysed",
      market: "XAUUSD",
      timing: "PRE_NEWS",
      ...analysis
    });

  } catch (error) {
    return reply({
      error: error.message || "Pre-news prediction failed."
    }, 500);
  }
}
