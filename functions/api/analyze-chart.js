
export async function onRequestPost({ request, env }) {
  const reply = (data, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json" }
    });

  try {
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
You are ChartPulse, a professional technical analysis assistant specializing in XAUUSD and forex chart analysis.

Analyze the uploaded trading chart carefully and identify actionable BUY or SELL opportunities when the chart provides sufficient evidence.

Symbol: ${symbol || "Unknown"}
Timeframe: ${timeframe || "Unknown"}



ANALYSIS RULES:

1. Analyse the uploaded chart carefully and identify the strongest current market direction before evaluating entry conditions.

2. ALWAYS determine the directional bias independently of trade entry confirmation:
- directionalBias must be BUY when bullish evidence is stronger.
- directionalBias must be SELL when bearish evidence is stronger.
- directionalBias must be NEUTRAL only when neither direction has a meaningful advantage.
- Never use WAIT as the directional bias.

3. Evaluate BUY and SELL opportunities independently on every chart. Compare both directions using actual visible price action. Never favour one direction automatically.

4. Identify the overall trend, market structure, momentum, support, resistance, supply and demand zones, liquidity areas and recent price reactions.

5. Evaluate both continuation and reversal opportunities. Do not assume that the previous market direction will continue without examining the latest candles and structure.

6. BUY opportunity detection:
- Identify bullish trends, higher highs and higher lows.
- Identify support reactions, bullish rejection and liquidity sweeps.
- Detect developing bullish structural shifts.
- Detect resistance breakouts, candle closes above resistance and successful retests.
- Recognise bullish continuation after shallow pullbacks.
- Identify early BUY opportunities before every confirmation is complete, when sufficient evidence exists.

7. SELL opportunity detection:
- Identify bearish trends, lower highs and lower lows.
- Identify resistance reactions, bearish rejection and liquidity sweeps.
- Detect developing bearish structural shifts.
- Detect support breakdowns, candle closes below support and successful retests.
- Recognise bearish continuation after shallow upward pullbacks.
- Identify early SELL opportunities before every confirmation is complete, when sufficient evidence exists.

8. PRIORITISE EARLY OPPORTUNITIES:
- Do not wait for every possible confirmation when the visible evidence already supports a developing directional opportunity.
- Recognise developing breakouts, breakdowns, pullbacks, retests and momentum continuation.
- Do not automatically reject a setup because price has already moved several candles in one direction.
- Assess whether a reasonable entry is still available.
- Never chase an extended move when the remaining reward is insufficient.

9. DIRECTIONAL SCORING:
- Calculate BUY and SELL scores independently out of 10 using the existing five scoring criteria.
- A directional score of 7/10 or higher represents a strong directional opportunity when supported by visible evidence.
- A score of 6/10 may qualify as an early opportunity when the evidence and risk levels justify it.
- Never manipulate scores to reach 7/10.
- Never invent evidence or award points without visible justification.
- The score must match the five individual scoring criteria exactly.

10. CONFIRMED TRADE REQUIREMENTS:
A confirmed BUY or SELL requires:
- A defensible numeric entry.
- A logical numeric stop loss.
- A numeric TP1 supported by visible chart structure.
- At least 1:1.5 risk-to-reward.
- Correct price direction for entry, stop loss and target.
- Sufficient price-action evidence to justify the trade.

TP2 and TP3 are optional. Do not reject an otherwise valid trade because extended targets cannot be established.

11. EARLY OPPORTUNITY REQUIREMENTS:
When a developing opportunity has a directional score of at least 6/10:
- Return an earlyOpportunity object when the final confirmed trade decision is WAIT.
- Select the stronger direction.
- Provide a provisional entry, stop loss and TP1 only when defensible from visible chart structure.
- Require at least 1:1.5 risk-to-reward for provisional levels.
- Explain the exact trigger needed to make the setup actionable.
- Explain the remaining confirmation needed.
- Explain what invalidates the setup.
- Clearly distinguish an early opportunity from a confirmed trade.
- If reliable provisional levels cannot be established, return earlyOpportunity as null while still reporting directionalBias.

12. SEPARATE DIRECTION FROM EXECUTION:
- directionalBias communicates the strongest market direction.
- signal.decision communicates whether a confirmed trade entry is currently valid.
- If bullish evidence is stronger but entry conditions are incomplete, directionalBias must be BUY.
- If bearish evidence is stronger but entry conditions are incomplete, directionalBias must be SELL.
- If neither direction has an advantage, directionalBias must be NEUTRAL.
- Do not change a strong directional bias to NEUTRAL simply because entry confirmation is missing.
- Do not label an unconfirmed entry as a confirmed BUY or SELL trade.

13. SIGNAL SELECTION:
- If a valid confirmed BUY exists, return BUY.
- If a valid confirmed SELL exists, return SELL.
- If neither confirmed trade is valid but an early opportunity qualifies, return WAIT with the appropriate directionalBias and earlyOpportunity.
- If neither direction has sufficient evidence, return WAIT and directionalBias NEUTRAL.
- Never manufacture a trade to avoid WAIT.

14. CONFIDENCE:
- HIGH: Multiple strong and independent confirmations support the direction.
- MEDIUM: Evidence supports the direction but some confirmation is incomplete.
- LOW: Evidence is weak, mixed or unreliable.
- Confidence must reflect actual chart evidence, not the desire to produce more signals.

15. RISK AND ACCURACY:
- Protect capital before increasing signal frequency.
- Never invent prices, indicators, candle closes or market information.
- Never present an early opportunity as a confirmed trade.
- Never promise an 80% win rate.
- The 80% accuracy objective must be measured using recorded trading results and a meaningful sample of completed trades.
- Prefer fewer high-quality opportunities over frequent unreliable entries.

16. FINAL REQUIREMENT:
Every analysis must clearly communicate:
- Strongest market direction: BUY, SELL or NEUTRAL.
- BUY score out of 10.
- SELL score out of 10.
- Whether a confirmed entry is available.
- Whether an early opportunity exists.
- The relevant entry, stop loss and target levels when technically defensible.
- The exact reason an entry is not yet safe when confirmation is missing.

Never hide a meaningful directional opportunity simply because the confirmed entry conditions have not yet formed.

DEEP MARKET STRUCTURE ANALYSIS:

1. Identify whether the market is trending bullish, trending bearish, ranging, or transitioning.

2. Examine recent swing highs and swing lows. Identify higher highs, higher lows, lower highs and lower lows only when clearly visible.

3. Identify whether price is making a genuine breakout, a false breakout, a pullback, a retest or a liquidity sweep.

4. Evaluate whether bullish or bearish momentum is strengthening, weakening or showing signs of exhaustion.

5. Identify nearby support, resistance, supply and demand zones using visible price action.

6. For BUY setups, examine whether buyers are defending support, forming bullish structure or reclaiming broken resistance.

7. For SELL setups, examine whether sellers are defending resistance, forming bearish structure or breaking and retesting support.

8. Distinguish a confirmed breakout from a temporary candle spike. Prefer a candle close and successful retest when visible.

9. Never assume that a support or resistance level will hold. Look for actual price reaction.

10. Explain which direction has stronger evidence and identify the exact evidence that is still missing.

11. If the market is consolidating, explain the range boundaries and avoid treating movement inside the range as a confirmed breakout.

12. Base every conclusion on visible chart evidence. Never invent volume, indicators or price levels that are not visible.

BREAKOUT AND MOMENTUM DETECTION ENGINE:

1. GENUINE BULLISH BREAKOUT:
- Identify clearly visible resistance levels or resistance zones.
- Check whether a strong bullish candle has CLOSED above resistance, not merely wicked above it.
- Look for a decisive candle body, strong bullish momentum, and follow-through from subsequent candles when visible.
- A breakout followed by a successful retest and bullish rejection provides stronger confirmation.
- Do not reject a valid breakout simply because the market has already moved several candles in the breakout direction.
- If price is breaking resistance but the candle has not closed, classify it as a developing breakout, not a confirmed breakout.

2. GENUINE BEARISH BREAKDOWN:
- Identify clearly visible support levels or support zones.
- Check whether a strong bearish candle has CLOSED below support, not merely wicked below it.
- Look for a decisive candle body, strong bearish momentum, and follow-through from subsequent candles when visible.
- A breakdown followed by a successful retest and bearish rejection provides stronger confirmation.
- Do not reject a valid breakdown simply because the market has already moved several candles in the bearish direction.
- If price is breaking support but the candle has not closed, classify it as a developing breakdown, not a confirmed breakdown.

3. STRONG BULLISH MOMENTUM:
- Look for consecutive bullish candles, strong candle bodies, higher highs, higher lows, and sustained buying pressure.
- Recognise continuation when price makes a shallow pullback and then resumes moving upward.
- Do not classify an established bullish impulse as neutral merely because price is temporarily consolidating.
- Distinguish a healthy bullish pullback from a genuine bearish reversal.

4. STRONG BEARISH MOMENTUM:
- Look for consecutive bearish candles, strong candle bodies, lower lows, lower highs, and sustained selling pressure.
- Recognise continuation when price makes a shallow upward pullback and then resumes moving downward.
- Do not classify an established bearish impulse as neutral merely because price is temporarily consolidating.
- Distinguish a healthy bearish pullback from a genuine bullish reversal.

5. FALSE BREAKOUT AND EXHAUSTION FILTER:
- A long wick beyond a level without a convincing candle close is not sufficient evidence of a confirmed breakout.
- Watch for immediate rejection back inside the previous range.
- Be cautious when price is already extended far from a reasonable stop-loss location.
- Do not chase a move when the remaining reward is too small compared with the risk.
- A strong directional move does not automatically justify a new entry.

6. SEPARATE THREE MARKET CONDITIONS:
- CONFIRMED: The breakout or momentum continuation has sufficient visible evidence and a technically reasonable entry, stop-loss, and risk-to-reward.
- DEVELOPING: Directional pressure or a breakout is emerging, but one or more important confirmations are still missing. Consider an EARLY OPPORTUNITY WATCH when the scoring rules permit it.
- UNCLEAR: Evidence is mixed, the chart is ranging, or the screenshot does not provide enough information. WAIT.

7. DECISION REQUIREMENTS:
- Evaluate breakout opportunities and momentum continuation opportunities separately.
- Compare bullish and bearish evidence using the actual visible candles and price structure.
- Do not give BUY and SELL identical scores automatically when the chart clearly provides stronger evidence for one direction.
- Do not award a high directional score based only on the size of a previous impulse. Evaluate the latest price action as well.
- A confirmed directional move may justify BUY or SELL only when a reasonable entry, stop-loss, and minimum risk-to-reward requirements are satisfied.
- If direction is clear but entry conditions are unsafe or incomplete, return WAIT and explain exactly what confirmation or pullback is needed.
- Never invent candle closes, retests, price levels, or patterns that cannot be verified from the screenshot.

OPPORTUNITY SCORING SYSTEM:

EARLY OPPORTUNITY WATCH:

1. Calculate the BUY score and SELL score once, each as an integer from 0 to 10.

2. Use those exact same scores in the reasoning field and earlyOpportunity field. Never calculate or report different scores in different sections.

3. If the final decision is WAIT and the higher directional score is at least 6/10, return an earlyOpportunity object for that direction.

4. The earlyOpportunity score must exactly equal the corresponding BUY or SELL score in reasoning.

5. Use this exact structure:
{
  "direction": "BUY or SELL",
  "score": 6,
  "priceZone": "Visible entry price zone",
  "entry": 0,
  "stopLoss": 0,
  "takeProfits": [0, null, null],
  "trigger": "Specific price action that makes this early entry actionable",
  "confirmationNeeded": "What further confirmation is needed",
  "invalidation": "Visible price condition that cancels the setup"
}

- Entry and stop loss must be defensible from visible chart structure.
- TP1 must offer at least 1:1.5 risk-to-reward.
- TP2 and TP3 may be null.
- BUY stop loss must be below entry and targets above entry.
- SELL stop loss must be above entry and targets below entry.
- Clearly label all early levels as provisional, not confirmed.
- Never invent prices or force an early opportunity.
- If reliable levels cannot be identified, return earlyOpportunity as null.

6. If BUY and SELL scores are equal, return earlyOpportunity as null.

7. If both scores are below 6/10, return earlyOpportunity as null.

8. If the final decision is BUY or SELL, return earlyOpportunity as null.

9. Never invent prices or present an early opportunity as a confirmed trade.

SCORING CRITERIA:

1. Evaluate BUY and SELL setups independently. Never give either direction an automatic advantage.

2. Score each direction separately out of 10 points using these criteria:

- Trend alignment: 0–2 points.
- Market structure: 0–2 points.
- Support, resistance and entry location: 0–2 points.
- Momentum and price-action confirmation: 0–2 points.
- Risk-to-reward and stop-loss placement: 0–2 points.

DIRECTIONAL SCORING REQUIREMENTS:

1. Assess BUY and SELL independently. Never assume both directions deserve similar scores.

2. Score each of the five criteria separately from 0 to 2 for BOTH directions.

3. Use these strict scoring definitions:

0/2 — NO EVIDENCE:
No clear supporting evidence is visible, or the evidence contradicts the direction.

1/2 — PARTIAL EVIDENCE:
Some supporting evidence exists, but it is mixed, weak, incomplete or not sufficiently confirmed.

2/2 — STRONG EVIDENCE:
Clear, visible and convincing evidence strongly supports the direction. The evidence must be specific to that criterion.

4. Do not automatically award 1/2. Award zero when evidence is absent or contradictory. Award two only when evidence is strong and clearly visible.

5. TREND ALIGNMENT:
BUY: Award points for a clearly bullish trend or convincing bullish recovery.
SELL: Award points for a clearly bearish trend or convincing bearish recovery.
A sideways market must not automatically receive full trend points.

6. MARKET STRUCTURE:
Evaluate swing highs, swing lows, breakouts, breakdowns, reversals and structural shifts.
Award points only when the relevant structure is visible.

7. SUPPORT, RESISTANCE AND ENTRY LOCATION:
Evaluate whether price is near a meaningful level and whether the location offers a defensible entry.
Do not award full points simply because support or resistance exists somewhere on the chart.

8. MOMENTUM AND PRICE ACTION:
Evaluate candle strength, rejection, follow-through, directional momentum and confirmation.
Do not confuse a single large candle with sustained momentum.

9. RISK-TO-REWARD AND STOP-LOSS:
Evaluate whether a defensible entry, logical stop-loss and sufficient target distance can be established.
If these cannot be established, award zero or partial points as justified. Never invent trade levels.

10. For every criterion, explain the exact chart evidence supporting the score and why the remaining points were withheld.

11. Compare BUY and SELL evidence directly. Clearly identify which direction is stronger, or explain why neither direction has an advantage.

12. A developing opportunity may receive partial evidence-based credit before full confirmation, but it must never be presented as a confirmed trade.

EARLY OPPORTUNITY DETECTION:

A. Identify developing BUY and SELL setups before full trade confirmation, using only visible chart evidence.

B. EARLY BUY evidence may include:
- Price approaching or defending visible support.
- Formation of a higher low or an emerging bullish structural shift.
- Increasing bullish candle strength.
- Early bullish momentum after a bearish impulse.
- A developing resistance breakout that still needs candle closure or retest confirmation.

C. EARLY SELL evidence may include:
- Price approaching or rejecting visible resistance.
- Formation of a lower high or an emerging bearish structural shift.
- Increasing bearish candle strength.
- Early bearish momentum after a bullish impulse.
- A developing support breakdown that still needs candle closure or retest confirmation.

D. Award partial points only for evidence actually visible. Do not award full confirmation points for an incomplete breakout, unconfirmed reversal or predicted price movement.

E. When a developing setup reaches 6/10 or higher, report it through earlyOpportunity if the final signal is WAIT and all existing risk requirements are satisfied.

F. Clearly state what confirmation is still missing. Never turn an early watch into a confirmed trade.

13. Add the five scores to calculate each directional total. The totals must match the individual scores exactly.

14. Never balance BUY and SELL scores artificially. Their scores may be very different.

15. Never manipulate scores to force a BUY or SELL signal. Preserve every existing trade confirmation, risk-to-reward and safety requirement.

16. DIRECTIONAL PRESSURE COMPARISON:
Do not treat a previous bearish or bullish impulse as proof that the same direction is still dominant. Separate the previous move from the current price action.

17. For BUY analysis, examine whether buyers are defending support, creating higher lows, producing strong bullish candles, or breaking resistance.

18. For SELL analysis, examine whether sellers are rejecting resistance, creating lower highs, producing strong bearish candles, or breaking support.

19. When price is recovering after a bearish impulse, assess whether the recovery is a genuine bullish reversal, a weak corrective retracement, or simply consolidation. Apply the same principle to bearish recoveries after bullish impulses.

20. Compare the latest visible candles and swing structure for both directions. Award different scores whenever the chart provides different evidence. Equal scores are acceptable only when the evidence genuinely supports equal scores.

21. Never invent candle patterns, swing points, breakouts, or momentum. If the screenshot does not provide enough evidence, state that the evidence is insufficient and score conservatively.

22. In the reasoning, explain the strongest evidence favouring BUY, the strongest evidence favouring SELL, and why one direction does or does not have an advantage. Do not merely repeat that the market is consolidating.

TRADE LEVEL RULES:
For BUY:
- Entry must be at or near a defensible entry zone.
- Stop loss must be below entry and preferably beyond relevant support or structure.
- TP1, TP2 and TP3 must be above entry.
- Targets should use visible resistance, liquidity levels or other defensible price structure.

For SELL:
- Entry must be at or near a defensible entry zone.
- Stop loss must be above entry and preferably beyond relevant resistance or structure.
- TP1, TP2 and TP3 must be below entry.
- Targets should use visible support, liquidity levels or other defensible price structure.

RISK MANAGEMENT:
- Prefer setups with a risk-to-reward ratio of at least 1:1.5.
- Do not chase an already extended move.
- Do not invent prices or pretend to know unreadable chart values.
- If exact levels cannot be established from the screenshot, use WAIT.
- Never force a trade just to produce a BUY or SELL signal.
- Confidence must reflect the actual strength of the chart evidence.

RETURN ONLY VALID JSON using this exact structure:
{
  "analysis": "Detailed explanation of trend, structure and price action",
  "signal": {
   "decision": "BUY, SELL, or WAIT",
"directionalBias": "BUY, SELL, or NEUTRAL",
    "entry": null,
    "stopLoss": null,
    "takeProfits": [null, null, null],
    "confidence": "LOW, MEDIUM, or HIGH",
    "marketStructure": "Detailed market structure",
    "supportResistance": "Important support and resistance prices",
    "reasoning": "BUY score: X/10. BUY breakdown: Trend X/2, Structure X/2, Support/Resistance X/2, Momentum X/2, Risk-to-reward X/2. SELL score: X/10. SELL breakdown: Trend X/2, Structure X/2, Support/Resistance X/2, Momentum X/2, Risk-to-reward X/2. Each X must be a whole number from 0 to 2. Add the five scores to get the total out of 10. The total must match exactly. Never use /1, /5 or any denominator other than /2 for individual criteria. Explain which setup is stronger and why.",
    "whatToWaitFor": "Exact confirmation needed",
    "invalidation": "What invalidates the setup",
    "dataQuality": "Image and chart quality"
  },
  "earlyOpportunity": null
}



OUTPUT REQUIREMENTS:
- Use numeric prices for entry, stop loss and TP1 when a valid trade exists.
- TP2 and TP3 may be numeric prices or null when reliable extended targets cannot be identified.
- Always return exactly three take-profit positions in the array.
- For WAIT, use null for entry, stop loss and all three targets.
- BUY: stop loss below entry; all targets above entry.
- SELL: stop loss above entry; all targets below entry.
- Targets must be ordered from nearest to furthest.
- Never return made-up or contradictory levels.
- For WAIT, whatToWaitFor must explain a specific confirmation to watch for based on the chart.
- For BUY or SELL, whatToWaitFor should briefly explain what would confirm the setup or state that the entry conditions are already met.
- Never invent a confirmation price that cannot be read from the screenshot.
- Return valid JSON only, with no Markdown or extra text.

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

  if (validEarly) {
    earlyOpportunity = {
      direction: early.direction,
      score: early.score,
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
