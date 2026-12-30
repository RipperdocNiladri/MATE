import { getCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { getAdminClient, getAuthenticatedUser } from '../_shared/supabase.ts';

const MAX_PROMPT_CHARS = 36_000;
const HOURLY_RATE_LIMIT = 40;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: getCorsHeaders(req) });
  }
  if (req.method !== 'POST') {
    return jsonResponse(req, { error: 'Method not allowed' }, 405);
  }

  const user = await getAuthenticatedUser(req);
  if (!user) return jsonResponse(req, { error: 'Unauthorized' }, 401);

  const geminiKey = Deno.env.get('GEMINI_API_KEY') ?? '';
  const model = Deno.env.get('GEMINI_MODEL') ?? 'gemini-2.0-flash';
  if (!geminiKey) {
    return jsonResponse(req, { error: 'GEMINI_API_KEY secret is not configured on the server.' }, 503);
  }

  const admin = getAdminClient();

  // Per-user hourly rate limit check
  const oneHourAgo = new Date(Date.now() - 3600 * 1000).toISOString();
  const { count } = await admin
    .from('ai_usage_logs')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .gte('created_at', oneHourAgo);

  if ((count ?? 0) >= HOURLY_RATE_LIMIT) {
    return jsonResponse(req, { error: 'Hourly AI usage limit reached. Please try again soon.' }, 429);
  }

  const body = await req.json().catch(() => ({}));
  const prompt = typeof body.prompt === 'string' ? body.prompt : '';
  const systemInstruction = typeof body.systemInstruction === 'string' ? body.systemInstruction : '';
  const action = ['summary', 'tutor', 'quiz', 'flashcards', 'notes'].includes(body.action)
    ? body.action
    : 'tutor';

  if (!prompt.trim() || prompt.length > MAX_PROMPT_CHARS) {
    return jsonResponse(req, { error: `Prompt must be between 1 and ${MAX_PROMPT_CHARS} characters.` }, 400);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30_000);

  try {
    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: systemInstruction ? { parts: [{ text: systemInstruction }] } : undefined,
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 2048 },
        }),
      }
    );

    if (!geminiRes.ok) {
      return jsonResponse(req, { error: `AI provider returned status ${geminiRes.status}` }, 502);
    }

    const data = await geminiRes.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

    await admin.from('ai_usage_logs').insert({
      user_id: user.id,
      action,
      input_chars: prompt.length,
      output_chars: text.length,
    });

    return jsonResponse(req, { text });
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return jsonResponse(req, { error: isAbort ? 'AI request timed out' : 'AI request failed' }, isAbort ? 504 : 500);
  } finally {
    clearTimeout(timeoutId);
  }
});
