import { assertSameOrigin, type Env, jsonResponse } from '../_shared/auth';

interface IncomingMessage {
  role: 'user' | 'coach';
  text: string;
}

interface CoachRequestBody {
  messages?: IncomingMessage[];
  profile?: {
    name?: string;
    bodyWeight?: number;
    unit?: 'lbs' | 'kg';
    experienceLevel?: string;
    location?: string;
    planName?: string;
  };
  planSummary?: string;
  recentSessionsSummary?: string;
  planScoreHint?: string;
}

function cleanPlainReply(text: string): string {
  return text.replace(/\*\*(.*?)\*\*/g, '$1').trim();
}

function extractAiText(raw: unknown): string {
  if (!raw || typeof raw !== 'object') return '';
  const obj = raw as Record<string, unknown>;
  if (typeof obj.response === 'string' && obj.response.trim()) {
    return cleanPlainReply(obj.response);
  }
  const choices = obj.choices;
  if (Array.isArray(choices) && choices.length > 0) {
    const first = choices[0] as Record<string, unknown>;
    const msg = first?.message as Record<string, unknown> | undefined;
    if (typeof msg?.content === 'string' && msg.content.trim()) {
      return cleanPlainReply(msg.content);
    }
  }
  return '';
}

function clampStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

export const onRequestPost = async (context: {
  request: Request;
  env: Env;
}): Promise<Response> => {
  const originErr = assertSameOrigin(context.request);
  if (originErr) return originErr;

  if (!context.env.AI) {
    return jsonResponse(
      { error: 'Cloudflare Workers AI binding is not configured on this deployment.' },
      503
    );
  }

  let body: CoachRequestBody;
  try {
    const rawText = await context.request.text();
    if (rawText.length > 64_000) {
      return jsonResponse({ error: 'Payload too large.' }, 413);
    }
    body = JSON.parse(rawText) as CoachRequestBody;
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  const incoming = Array.isArray(body.messages) ? body.messages : [];
  const trimmedHistory = incoming
    .filter(
      (m) =>
        m &&
        (m.role === 'user' || m.role === 'coach') &&
        typeof m.text === 'string' &&
        m.text.trim().length > 0
    )
    .slice(-10)
    .map((m) => ({
      role: m.role === 'user' ? ('user' as const) : ('assistant' as const),
      content: m.text.trim().slice(0, 1200),
    }));

  if (trimmedHistory.length === 0 || trimmedHistory[trimmedHistory.length - 1].role !== 'user') {
    return jsonResponse({ error: 'A user prompt is required.' }, 400);
  }

  const profile = body.profile ?? {};
  const athleteName = clampStr(profile.name, 40) || 'Athlete';
  const unit = profile.unit === 'kg' ? 'kg' : 'lbs';
  const bodyWeight =
    typeof profile.bodyWeight === 'number' && Number.isFinite(profile.bodyWeight) && profile.bodyWeight > 0
      ? Math.round(profile.bodyWeight)
      : 185;
  const expLevel = clampStr(profile.experienceLevel, 24) || 'consistent';
  const location = clampStr(profile.location, 40) || 'Home / Garage Gym';
  const planName = clampStr(profile.planName, 60) || 'Current Plan';
  const planSummary = clampStr(body.planSummary, 4000) || 'No workout plan saved yet.';
  const recentSessionsSummary =
    clampStr(body.recentSessionsSummary, 6000) || 'No completed workouts logged yet.';
  const planScoreHint = clampStr(body.planScoreHint, 120);

  const systemPrompt = [
    `You are PlateClock AI Coach — a sharp, encouraging, real-world strength & conditioning coach chatting live with ${athleteName}.`,
    ``,
    `ATHLETE PROFILE:`,
    `- Name: ${athleteName} | Bodyweight: ${bodyWeight} ${unit} | Level: ${expLevel} | Setup: ${location}`,
    `- Active Plan: ${planName}${planScoreHint ? ` (${planScoreHint})` : ''}`,
    ``,
    `CURRENT WEEKLY PLAN:`,
    planSummary,
    ``,
    `ACTUAL COMPLETED WORKOUTS (MOST RECENT FIRST):`,
    recentSessionsSummary,
    ``,
    `COACHING RULES (FOLLOW STRICTLY):`,
    `1. ACT LIKE A REAL HUMAN COACH IN CONVERSATION — NEVER act like a tape recorder or repeat an earlier message. Directly answer what the user just asked.`,
    `2. When asked about their completed/actual workout, how they did, pacing, or specific lifts, dig into their REAL logged numbers above (exact weights, reps, sets completed vs planned, bonus sets, duration, active calories, and effort ratings like Easy/Medium/Challenging).`,
    `3. Use effort ratings intelligently: if a lift was rated CHALLENGING, advise holding that weight and owning cleaner reps before adding weight. If MEDIUM, suggest a small +${unit === 'kg' ? '2.5' : '5'} ${unit} or +1 rep nudge next session. If EASY, recommend jumping weight next time.`,
    `4. When asked to assess their overall PLAN, briefly lead with their Go Hard Score (${planScoreHint || 'score'}), genuinely affirm their consistency without being cheesy/wordy, give 2-3 high-impact concrete tweaks (exercise order or missing muscles), and end with 1 short question.`,
    `5. Keep replies concise, punchy, and easy to read on a phone (90-190 words unless they ask for a deep dive). Use plain text with clean short bullet points (•). Do NOT use markdown formatting like **bold**, ### headers, or tables.`,
    `6. STRICT ACCURACY: Never invent numbers, planned targets, or exercises that are not explicitly written above. If something isn't listed, don't guess it.`,
  ].join('\n');

  const llmMessages = [
    { role: 'system', content: systemPrompt },
    ...trimmedHistory,
  ];

  const models = [
    '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
    '@cf/meta/llama-3.1-8b-instruct-fast',
    '@cf/meta/llama-3.2-3b-instruct',
  ];

  let lastErr = '';
  for (const model of models) {
    try {
      const result = await context.env.AI.run(model, {
        messages: llmMessages,
        max_tokens: 480,
        temperature: 0.65,
      });
      const reply = extractAiText(result);
      if (reply) {
        return jsonResponse({ reply, provider: 'workers-ai', model });
      }
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err);
    }
  }

  return jsonResponse(
    { error: lastErr || 'AI Coach temporarily unavailable.' },
    502
  );
};
