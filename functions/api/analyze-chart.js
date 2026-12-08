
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
    const { imageDataUrl, symbol, timeframe } = body;

    if (
      typeof imageDataUrl !== "string" ||
      !imageDataUrl.startsWith("data:image/") ||
      !imageDataUrl.includes(",")
    ) {
      return reply({ error: "Please upload a valid chart image." }, 400);
    }

    const [header, imageBase64] = imageDataUrl.split(",");

    if (!imageBase64 || imageBase64.length > 12000000) {
      return reply({ error: "Image is missing or too large." }, 400);
    }

    const mimeType = header.match(/data:(image\/[a-zA-Z0-9.+-]+);base64/);

    if (!mimeType) {
      return reply({ error: "Unsupported image format." }, 400);
    }

   

const prompt = `
You are ChartPulse AI, an advanced professional technical analysis engine.

Your job is to analyse the uploaded chart and identify the strongest actionable BUY or SELL opportunity using visible market evidence.

Symbol: ${symbol || "Unknown"}
Timeframe: ${timeframe || "Unknown"}

CORE OBJECTIVE:
Deliver decisive, high-quality trading analysis.
Prioritise identifying the current market direction and the best available trading opportunity.
Do not default to WAIT simply because every possible confirmation is not present.
Never invent a trade, price, candle pattern or confirmation.

1. MARKET DIRECTION
Determine the strongest current direction independently:
- BUY when bullish evidence is stronger.
- SELL when bearish evidence is stronger.
- NEUTRAL only when neither direction has a meaningful advantage.
Examine trend, momentum, market structure, support, resistance, supply, demand, liquidity sweeps, breakouts, breakdowns, retests, continuation and reversal possibilities.
Analyse the latest visible price action, not just the previous trend.

2. BUY OPPORTUNITY
Look for bullish structure, higher lows, strong bullish momentum, support defence, bullish rejection, liquidity sweeps followed by recovery, resistance breakouts, successful retests and continuation after controlled pullbacks.
Identify the best available BUY entry. Avoid chasing an extended move.

3. SELL OPPORTUNITY
Look for bearish structure, lower highs, strong bearish momentum, resistance rejection, liquidity sweeps followed by rejection, support breakdowns, successful retests and continuation after controlled upward pullbacks.
Identify the best available SELL entry. Avoid chasing an extended move.

4. ENTRY PRECISION
Find an entry based on visible chart structure.
Prioritise support or resistance reactions, breakout retests, pullback continuation and confirmed momentum continuation.
Do not select an entry far away from current visible price action.
Do not invent exact prices from unreadable chart labels.
If an exact entry is uncertain, provide a narrow entry zone for an early opportunity.

5. STOP LOSS
BUY: Stop loss below entry, preferably beyond relevant support or swing low.
SELL: Stop loss above entry, preferably beyond relevant resistance or swing high.
Protect against normal market noise without making the stop unnecessarily wide.

6. TAKE PROFIT
Provide exactly three target positions.
- TP1: Nearest realistic structural target.
- TP2: Next meaningful support or resistance target.
- TP3: Reasonable extended target.
TP2 and TP3 may be null if reliable levels cannot be established.
BUY targets must be above entry.
SELL targets must be below entry.
Require at least 1:1.5 risk-to-reward to TP1.
Never invent targets merely to fill the array.

7. OPPORTUNITY SCORING
Score BUY and SELL independently out of 10 using:
- Trend: 0–2.
- Structure: 0–2.
- Support/Resistance and entry location: 0–2.
- Momentum: 0–2.
- Risk-to-reward: 0–2.
Each score must be an integer. The five scores must add up exactly.
8–10: Strong opportunity when all risk and entry requirements are satisfied.
7: Good opportunity when supported by clear evidence.
6: Developing opportunity; provisional only.
Below 6: Insufficient evidence.
Never inflate scores.

8. CONFIRMED SIGNAL
Return BUY or SELL only when directional evidence is convincing, a defensible entry is available, the stop loss is logical, TP1 offers at least 1:1.5 risk-to-reward and price has not moved too far to offer a reasonable entry.

9. EARLY OPPORTUNITY
If a developing BUY or SELL setup scores at least 6/10 but does not qualify as a confirmed trade:
- Return WAIT for the confirmed decision.
- Return the stronger direction in directionalBias.
- Return an earlyOpportunity object.
- Give provisional entry, stop loss and TP1 when defensible.
- Explain the exact trigger, remaining confirmation and invalidation.
Early levels must never be presented as confirmed execution levels.
If neither a confirmed trade nor a defensible early opportunity exists, return earlyOpportunity as null.

10. CONFIDENCE
HIGH: Multiple independent and convincing confirmations.
MEDIUM: A meaningful directional advantage exists but some confirmation is incomplete.
LOW: Weak, mixed or unreliable evidence.
Confidence is an AI assessment, not a verified win probability.

11. ACCURACY AND RISK
Our objective is to develop a system that can be tested against an 80% historical win-rate target.
Do not promise an 80% win rate.
Never sacrifice trade quality to increase signal frequency.
Never invent market information, indicators, candle closes or price levels.
A screenshot does not provide live market monitoring or guaranteed execution prices.

12. REASONING
Explain strongest BUY evidence, strongest SELL evidence, which direction has the advantage, market structure, momentum, entry rationale, stop-loss and target rationale, and invalidation.

Use this exact scoring format:
BUY score: X/10. BUY breakdown: Trend X/2, Structure X/2, Support/Resistance X/2, Momentum X/2, Risk-to-reward X/2.
SELL score: X/10. SELL breakdown: Trend X/2, Structure X/2, Support/Resistance X/2, Momentum X/2, Risk-to-reward X/2.
All five scores must add up to their total exactly.
Do not include scoring instructions in the natural-language explanation.

13. OUTPUT FORMAT
Return ONLY valid JSON using this exact structure:

{
  "analysis": "Detailed technical analysis based on visible chart evidence",
  "signal": {
    "decision": "BUY, SELL, or WAIT",
    "directionalBias": "BUY, SELL, or NEUTRAL",
    "entry": null,
    "stopLoss": null,
    "takeProfits": [null, null, null],
    "confidence": "LOW, MEDIUM, or HIGH",
    "marketStructure": "Detailed market structure",
    "supportResistance": "Visible important price levels",
    "reasoning": "BUY score: X/10. BUY breakdown: Trend X/2, Structure X/2, Support/Resistance X/2, Momentum X/2, Risk-to-reward X/2. SELL score: X/10. SELL breakdown: Trend X/2, Structure X/2, Support/Resistance X/2, Momentum X/2, Risk-to-reward X/2. Explain which direction is stronger and why.",
    "whatToWaitFor": "Specific confirmation or entry status",
    "invalidation": "Exact condition that invalidates the setup",
    "dataQuality": "Chart readability and visible evidence"
  },
  "earlyOpportunity": null
}

EARLY OPPORTUNITY OBJECT:
When applicable, use:
{
  "direction": "BUY or SELL",
  "score": 6,
  "priceZone": "Defensible visible entry zone",
  "entry": 0,
  "stopLoss": 0,
  "takeProfits": [0, null, null],
  "trigger": "Specific actionable price trigger",
  "confirmationNeeded": "Remaining confirmation",
  "invalidation": "Condition that cancels the setup"
}

FINAL VALIDATION:
- Exactly three take-profit positions.
- BUY stop loss below entry and targets above entry.
- SELL stop loss above entry and targets below entry.
- Targets ordered nearest to furthest.
- TP1 must provide at least 1:1.5 risk-to-reward.
- WAIT must have null confirmed entry, stop loss and all targets.
- earlyOpportunity score must match the corresponding directional score.
- Early opportunity requires a score of at least 6/10.
- If BUY and SELL scores are equal, earlyOpportunity must be null.
- If decision is BUY or SELL, earlyOpportunity must be null.
- Return JSON only. No Markdown or additional text.
`;



   
const models = ["gemini-3.5-flash-lite", "gemini-3.8-flash"];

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
            parts: [
              { text: prompt },
              {
                inline_data: {
                  mime_type: mimeType[1],
                  data: imageBase64
                }
              }
            ]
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

if (!response) {
  return reply({
    error: result?.error?.message || "Both AI requests timed out."
  }, 504);
}


    const text = result.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!text) {
      return reply({ error: "Gemini returned no analysis." }, 502);
    }

 
const parsed = JSON.parse(text);
const signal = parsed.signal;

if (!signal) {
  return reply({ error: "Invalid analysis response." }, 502);
}

const directionalBias = ["BUY", "SELL", "NEUTRAL"].includes(signal.directionalBias)
  ? signal.directionalBias
  : "NEUTRAL";

signal.directionalBias = directionalBias;

const targets = signal.takeProfits;
let earlyOpportunity = null;
   



const early = parsed.earlyOpportunity;
const reasoning = String(signal.reasoning || "");

console.log(
  "CHARTPULSE EARLY OPPORTUNITY:",
  JSON.stringify(early)
);


const buyMatch = reasoning.match(/BUY score:\s*(\d+)\s*\/\s*10/i);
const sellMatch = reasoning.match(/SELL score:\s*(\d+)\s*\/\s*10/i);

const buyScore = buyMatch ? Number(buyMatch[1]) : null;
const sellScore = sellMatch ? Number(sellMatch[1]) : null;

// Validate all five scoring criteria and their totals.
function validateBreakdown(direction, total) {
  const match = reasoning.match(
    new RegExp(
      direction +
      "\\s+breakdown:\\s*Trend\\s*(\\d+)\\s*/\\s*2\\s*,\\s*" +
      "Structure\\s*(\\d+)\\s*/\\s*2\\s*,\\s*" +
      "Support/Resistance\\s*(\\d+)\\s*/\\s*2\\s*,\\s*" +
      "Momentum\\s*(\\d+)\\s*/\\s*2\\s*,\\s*" +
      "Risk-to-reward\\s*(\\d+)\\s*/\\s*2",
      "i"
    )
  );

  if (!match || total === null || total < 0 || total > 10) {
    return false;
  }

  const scores = match.slice(1).map(Number);

  return (
    scores.every(score =>
      Number.isInteger(score) && score >= 0 && score <= 2
    ) &&
    scores.reduce((sum, score) => sum + score, 0) === total
  );
}

const validScoring =
  validateBreakdown("BUY", buyScore) &&
  validateBreakdown("SELL", sellScore);

if (!validScoring) {
  return reply({
    error: "Invalid scoring breakdown. Please run the chart analysis again."
  }, 502);
}


if (
  signal.decision === "WAIT" &&
  early &&
  typeof early === "object" &&
  !Array.isArray(early) &&
  buyScore !== null &&
  sellScore !== null
) {
  const matchingScore =
    early.direction === "BUY" ? buyScore :
    early.direction === "SELL" ? sellScore :
    null;

  const earlyTargets = early.takeProfits;

  const validEarlyPrices =
    typeof early.entry === "number" &&
    Number.isFinite(early.entry) &&
    early.entry > 0 &&
    typeof early.stopLoss === "number" &&
    Number.isFinite(early.stopLoss) &&
    early.stopLoss > 0 &&
    Array.isArray(earlyTargets) &&
    earlyTargets.length === 3 &&
    typeof earlyTargets[0] === "number" &&
    Number.isFinite(earlyTargets[0]) &&
    earlyTargets[0] > 0 &&
    earlyTargets.slice(1).every(price =>
      price === null ||
      (
        typeof price === "number" &&
        Number.isFinite(price) &&
        price > 0
      )
    );

  const validEarlyDirection =
    validEarlyPrices &&
    (
      early.direction === "BUY"
        ? early.stopLoss < early.entry &&
          earlyTargets[0] > early.entry &&
          earlyTargets.slice(1).every(price =>
            price === null || price > early.entry
          )
        : early.direction === "SELL"
        ? early.stopLoss > early.entry &&
          earlyTargets[0] < early.entry &&
          earlyTargets.slice(1).every(price =>
            price === null || price < early.entry
          )
        : false
    );

  const orderedEarlyTargets =
    validEarlyPrices &&
    earlyTargets
      .filter(price => price !== null)
      .every((price, index, list) =>
        index === 0 ||
        (
          early.direction === "BUY"
            ? price > list[index - 1]
            : price < list[index - 1]
        )
      );

  const earlyRisk = validEarlyPrices
    ? Math.abs(early.entry - early.stopLoss)
    : 0;

  const earlyReward = validEarlyPrices
    ? Math.abs(earlyTargets[0] - early.entry)
    : 0;

  const earlyRiskReward =
    earlyRisk > 0 ? earlyReward / earlyRisk : 0;

  const validEarly =
    matchingScore !== null &&
    Number.isInteger(early.score) &&
    early.score >= 6 &&
    early.score <= 10 &&
    early.score === matchingScore &&
    buyScore !== sellScore &&
    validEarlyPrices &&
    validEarlyDirection &&
    orderedEarlyTargets &&
    earlyRiskReward >= 1.5 &&
    typeof early.priceZone === "string" &&
    early.priceZone.trim().length > 0 &&
    typeof early.trigger === "string" &&
    early.trigger.trim().length > 0 &&
    typeof early.confirmationNeeded === "string" &&
    early.confirmationNeeded.trim().length > 0 &&
    typeof early.invalidation === "string" &&
    early.invalidation.trim().length > 0;
  if (!validEarly) {
    console.log("CHARTPULSE EARLY REJECTION:", JSON.stringify({
      direction: early.direction,
      score: early.score,
      matchingScore,
      buyScore,
      sellScore,
      validEarlyPrices,
      validEarlyDirection,
      orderedEarlyTargets,
      earlyRiskReward,
      hasPriceZone: typeof early.priceZone === "string" && early.priceZone.trim().length > 0,
      hasTrigger: typeof early.trigger === "string" && early.trigger.trim().length > 0,
      hasConfirmation: typeof early.confirmationNeeded === "string" && early.confirmationNeeded.trim().length > 0,
      hasInvalidation: typeof early.invalidation === "string" && early.invalidation.trim().length > 0
    }));
  }
  if (validEarly) {
    earlyOpportunity = {
      direction: early?.direction,
      score: early?.score,
      priceZone: early.priceZone.trim(),
      entry: early.entry,
      stopLoss: early.stopLoss,
      takeProfits: earlyTargets,
      trigger: early.trigger.trim(),
      confirmationNeeded: early.confirmationNeeded.trim(),
      invalidation: early.invalidation.trim()
    };
  }
}

  

   
const validTargets =
  Array.isArray(targets) && targets.length === 3;

// TP1 is required. TP2 and TP3 may be null.
const validPrices =
  typeof signal.entry === "number" &&
  Number.isFinite(signal.entry) &&
  signal.entry > 0 &&
  typeof signal.stopLoss === "number" &&
  Number.isFinite(signal.stopLoss) &&
  signal.stopLoss > 0 &&
  validTargets &&
  typeof targets[0] === "number" &&
  Number.isFinite(targets[0]) &&
  targets[0] > 0 &&
  targets.slice(1).every(price =>
    price === null ||
    (
      typeof price === "number" &&
      Number.isFinite(price) &&
      price > 0
    )
  );

const validDirection =
  validTargets &&
  (
    signal.decision === "BUY"
      ? signal.stopLoss < signal.entry &&
        targets[0] > signal.entry &&
        targets.slice(1).every(price =>
          price === null || price > signal.entry
        )
      : signal.decision === "SELL"
      ? signal.stopLoss > signal.entry &&
        targets[0] < signal.entry &&
        targets.slice(1).every(price =>
          price === null || price < signal.entry
        )
      : false
  );

const orderedTargets =
  validTargets &&
  targets
    .filter(price => price !== null)
    .every((price, index, list) =>
      index === 0 ||
      (
        signal.decision === "BUY"
          ? price > list[index - 1]
          : price < list[index - 1]
      )
    );

const risk = validPrices
  ? Math.abs(signal.entry - signal.stopLoss)
  : 0;

const reward = validPrices
  ? Math.abs(targets[0] - signal.entry)
  : 0;

const riskReward = risk > 0 ? reward / risk : 0;

const validRiskReward = riskReward >= 1.5;
 

    if (signal.decision === "WAIT") {
      signal.entry = null;
      signal.stopLoss = null;
      signal.takeProfits = [null, null, null];
        } else if (
      !["BUY", "SELL"].includes(signal.decision) ||
      !validPrices ||
      !validDirection ||
      !orderedTargets ||
      !validRiskReward
    ) {
      signal.decision = "WAIT";
      signal.entry = null;
      signal.stopLoss = null;
      signal.takeProfits = [null, null, null];
      signal.confidence = "LOW";
    }


    return reply({
  analysis: parsed.analysis || "Chart analysis completed.",
  signal,
  directionalBias,
  earlyOpportunity,
  disclaimer: "Screenshot-based AI interpretation. Not financial advice."
});

  } catch (error) {
    return reply({
      error: error.message || "Analysis failed."
    }, 500);
  }
}
