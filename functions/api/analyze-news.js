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

    const events = body.events.slice(0, 30).map(event => ({
      title: clean(event.title),
      impact: clean(event.impact, 20).toLowerCase(),
      actual: clean(event.actual),
      forecast: clean(event.forecast),
      previous: clean(event.previous),
      ts: Number(event.ts)
    })).filter(event =>
      event.title &&
      Number.isFinite(event.ts) &&
      ["high", "medium"].includes(event.impact)
    );

    const hasValue = value =>
      value &&
      !["pending", "n/a", "na", "not available", "—", "-"]
        .includes(value.toLowerCase());

    const releasedEvents = events.filter(event =>
      hasValue(event.actual) && hasValue(event.forecast)
    );

    const upcomingEvents = events
      .filter(event => event.ts * 1000 > Date.now())
      .sort((a, b) => a.ts - b.ts)
      .slice(0, 8)
      .map(event => ({
        title: event.title,
        impact: event.impact,
        timestamp: event.ts,
        forecast: event.forecast,
        previous: event.previous
      }));

    if (!releasedEvents.length) {
      return reply({
        status: "awaiting_actual",
        usdBias: "INSUFFICIENT DATA",
        goldBias: "WAIT",
        confidence: "LOW",
        summary: "No released USD events currently have both actual and forecast figures. Wait for actual results before assessing the news surprise.",
        drivers: [],
        upcomingEvents,
        chartConfirmation: "Do not take a BUY or SELL decision from pending forecasts. Wait for actual results and confirm direction using the XAUUSD chart.",
        disclaimer: "News analysis is informational, not a trade signal."
      });
    }

    const prompt = `
You are ChartPulse News Intelligence, an economic-news analyst
specializing in the US dollar and XAUUSD gold.

Analyse the following released USD economic events.

RELEASED EVENTS:
${JSON.stringify(releasedEvents)}

UPCOMING USD EVENTS:
${JSON.stringify(upcomingEvents)}

IMPORTANT ANALYSIS RULES:

1. Compare ACTUAL against FORECAST. The difference is the news surprise.
2. Consider the type of economic indicator before interpreting the surprise.
3. Do not assume that a higher number is always USD-positive or that a lower number is always USD-negative.
4. Consider employment, inflation, growth, consumer activity and central-bank implications in context.
5. Explain when different releases conflict or provide insufficient evidence.
6. A stronger USD can put downward pressure on gold; a weaker USD can support gold. These relationships are not guaranteed.
7. Do not invent economic results, market prices or events.
8. Do not claim that an upcoming forecast is an actual result.
9. Upcoming high-impact events can increase volatility. Explain this risk without predicting a guaranteed move.
10. Never issue a BUY or SELL trade signal from economic news alone. XAUUSD chart confirmation is required.
11. Use LOW confidence when evidence is limited or conflicting. Do not inflate confidence.

Return ONLY valid JSON in this exact structure:

{
  "usdBias": "BULLISH, BEARISH, NEUTRAL, or INSUFFICIENT DATA",
  "goldBias": "BULLISH, BEARISH, NEUTRAL, or WAIT",
  "confidence": "LOW, MEDIUM, or HIGH",
  "summary": "A concise explanation of the current news direction.",
  "drivers": [
    {
      "event": "Economic event name",
      "surprise": "Brief actual-versus-forecast comparison",
      "impact": "Explain its likely USD and gold implication"
    }
  ],
  "upcomingRisk": "Explain the next relevant event risk, or state that no upcoming event was supplied.",
  "chartConfirmation": "Explain what must be checked on the XAUUSD chart before considering a trade."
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
            headers: { "Content-Type": "application/json" },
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
            message: error.message || "Gemini request timed out."
          }
        };
        response = null;
      }

      if (response?.ok) break;
    }

    if (!response?.ok) {
      return reply({
        error: result?.error?.message || "Gemini news analysis failed."
      }, 502);
    }

    const text = result.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!text) {
      return reply({ error: "Gemini returned no news analysis." }, 502);
    }

    const analysis = JSON.parse(text);

    const validUSD = [
      "BULLISH", "BEARISH", "NEUTRAL", "INSUFFICIENT DATA"
    ];
    const validGold = [
      "BULLISH", "BEARISH", "NEUTRAL", "WAIT"
    ];
    const validConfidence = ["LOW", "MEDIUM", "HIGH"];

    if (
      !validUSD.includes(analysis.usdBias) ||
      !validGold.includes(analysis.goldBias) ||
      !validConfidence.includes(analysis.confidence) ||
      typeof analysis.summary !== "string" ||
      !Array.isArray(analysis.drivers) ||
      typeof analysis.chartConfirmation !== "string"
    ) {
      return reply({ error: "Gemini returned an invalid news analysis." }, 502);
    }

    return reply({
      status: "analysed",
      ...analysis,
      upcomingEvents,
      disclaimer: "Economic news analysis is not a trade signal. Confirm direction on the XAUUSD chart."
    });

  } catch (error) {
    return reply({
      error: error.message || "News analysis failed."
    }, 500);
  }
}
