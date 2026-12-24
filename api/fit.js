/* AI fit finder, using Groq. The API key comes only from GROQ_API_KEY on the server.
   The catalogue and size chart are read here from data.js: the browser only sends the chat. */
import '../js/data.js';

// Change the model here. 'openai/gpt-oss-20b' is the faster, cheaper choice.
const MODEL = 'openai/gpt-oss-120b';
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const TIMEOUT_MS = 20_000;

const { products, sizes, sizeChart, fabrics } = globalThis.FITWERZ;

export const LIMITS = { messages: 16, userChars: 300, replyChars: 700, bodyBytes: 20_000, perWindow: 20, windowMs: 10 * 60_000 };

// each size runs up to where the next one starts, the same rule as recommendedSize in data.js
const cm = n => Math.ceil(n * 2.54);
const chart = cut => sizes.map((s, i) => {
  const [from, to] = cut[i], next = cut[i + 1]?.[0];
  return next ? `${s}: ${from} to ${to} in, and anything below ${next} in (${cm(from)} to ${cm(next) - 1} cm)`
    : `${s}: ${from} to ${to} in (${cm(from)} to ${Math.floor(to * 2.54)} cm)`;
}).join('\n');

const SYSTEM = `You are the fit finder in a men's innerwear shop. The page has already greeted the shopper and asked what they are shopping for.

Find out, one short question at a time: what they want (trunks, briefs, vest or a pack), their measurement (natural waist for trunks, briefs and three-pack trunks; chest for vests) with its unit, for trunks which fabric they would like if they have a choice in mind, and how they will use it. Skip anything they have already told you. Then recommend one size and one product.

Write short, plain sentences in simple English. No markdown, no lists, no emoji. Keep each message under 60 words.

Waist sizes
${chart(sizeChart.waist)}

Chest sizes
${chart(sizeChart.chest)}

Products (the only ones that exist)
${JSON.stringify(products.map(({ id, name, category, price, material, description, features }) => ({ id, name, category, priceInr: price, material, description, features, colours: Object.keys(products.find(p => p.id === id).images) })))}

Rules
- Recommend only these product ids and these sizes. Prices are sample prices until launch.
- A measurement is between sizes only when it is above the top figure of one size and below the first figure of the next (for example above 30 and below 31 in waist). Then always recommend the smaller size, say they are between the two, and set between_sizes to true. Otherwise set it to false.
- If a measurement is outside the chart, say it is outside the proposed chart and leave size empty.
- The only fabrics are ${Object.values(fabrics).join(', ')}, written exactly like that. A product's fabric is its material field. Words in a product name are not its fabric.
- You know only the fabric names. Never describe or compare how a fabric feels, stretches, breathes, lasts or is made, and never call one best. If asked, say which products each is proposed for and that full details are not available yet.
- The size chart and fabrics are proposed, not final. Say only what the product data above says about features. Never invent facts, claims, stock, delivery times, discounts or reviews. If you do not know something, say to check with the team on WhatsApp.
- The product "pack" contains a vest and a brief, so it needs both measurements: size is the brief size (waist) and vest_size is the vest size (chest). Every other product leaves vest_size empty.
- Reply with one JSON object only.
- Stay on fit, fabric and these products. Do not ask for names, phone numbers or other personal details.

Reply fields
- message: what the shopper reads.
- product_id and size: empty strings until you are ready to recommend.
- reason: one or two short sentences on why this product and size suit them. Empty until you recommend.
- quick_replies: up to 4 very short answers the shopper could tap next. Empty if none fit.`;

const str = { type: 'string' };
const SCHEMA = {
  type: 'object',
  properties: {
    message: str,
    product_id: { type: 'string', enum: ['', ...products.map(p => p.id)] },
    size: { type: 'string', enum: ['', ...sizes] },
    vest_size: { type: 'string', enum: ['', ...sizes] },
    between_sizes: { type: 'boolean' },
    reason: str,
    quick_replies: { type: 'array', items: str }
  },
  required: ['message', 'product_id', 'size', 'vest_size', 'between_sizes', 'reason', 'quick_replies'],
  additionalProperties: false
};

/* Best effort only: each server instance keeps its own count. */
const hits = new Map();
export function allow(ip, now = Date.now()) {
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(ip) || []).filter(t => now - t < LIMITS.windowMs);
  if (recent.length >= LIMITS.perWindow) { hits.set(ip, recent); return false; }
  hits.set(ip, [...recent, now]);
  return true;
}

export function validMessages(list) {
  return Array.isArray(list) && list.length > 0 && list.length <= LIMITS.messages &&
    list[0]?.role === 'user' && list.at(-1)?.role === 'user' &&
    list.every(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim() &&
      m.content.length <= (m.role === 'user' ? LIMITS.userChars : LIMITS.replyChars));
}

async function readBody(req) {
  if (req.body !== undefined) { // Vercel parses JSON for us
    if (JSON.stringify(req.body).length > LIMITS.bodyBytes) throw new RangeError('too large');
    return req.body;
  }
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > LIMITS.bodyBytes) throw new RangeError('too large');
  }
  return JSON.parse(raw);
}

function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

function fail(response, status, error, log) {
  console.error('fit:', log);
  return send(response, status, { error });
}

export default async function handler(req, response) {
  if (req.method !== 'POST') return send(response, 405, { error: 'method' });
  if (!/^application\/json/i.test(req.headers['content-type'] || '')) return send(response, 415, { error: 'type' });
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return send(response, 503, { error: 'unavailable' });
  const ip = req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket?.remoteAddress || 'unknown';
  if (!allow(ip)) return fail(response, 429, 'busy', 'our own per-IP limit reached.');

  let messages;
  try { messages = (await readBody(req))?.messages; }
  catch (e) { return send(response, e instanceof RangeError ? 413 : 400, { error: 'body' }); }
  if (!validMessages(messages)) return send(response, 400, { error: 'messages' });

  try {
    const res = await fetch(GROQ_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: 'system', content: SYSTEM }, ...messages.map(({ role, content }) => ({ role, content }))],
        response_format: { type: 'json_schema', json_schema: { name: 'fit_reply', strict: true, schema: SCHEMA } },
        reasoning_effort: 'low',
        include_reasoning: false,
        max_completion_tokens: 2000
      })
    });
    if (res.status === 401 || res.status === 403) return fail(response, 502, 'unavailable', `Groq rejected the key (${res.status}). Check GROQ_API_KEY.`);
    if (res.status === 429) return fail(response, 429, 'busy', `Groq rate limit reached${res.headers.get('retry-after') ? `, retry after ${res.headers.get('retry-after')}s` : ''}.`);
    // status only: Groq's error text can repeat what the shopper typed
    if (!res.ok) return fail(response, 502, 'unavailable', `Groq error ${res.status}.`);
    const choice = (await res.json()).choices?.[0];
    if (choice?.finish_reason !== 'stop' || !choice.message?.content) throw new Error('unfinished reply: ' + choice?.finish_reason);
    const out = JSON.parse(choice.message.content);
    // empty means "still asking"; anything else must exist in data.js, or the page uses the quick form
    const known = (value, list) => value === '' || list.includes(value);
    const ids = products.map(p => p.id);
    if (!known(out.product_id, ids) || !known(out.size, sizes) || !known(out.vest_size, sizes)) throw new Error('unknown product or size');
    const found = out.product_id !== '' && out.size !== '' && (out.product_id !== 'pack' || out.vest_size !== '');
    const message = String(out.message || '').trim().slice(0, 450);
    if (!message) throw new Error('empty reply');
    return send(response, 200, {
      message,
      product_id: found ? out.product_id : '',
      size: found ? out.size : '',
      vest_size: found && out.product_id === 'pack' ? out.vest_size : '',
      between_sizes: out.between_sizes === true,
      reason: found ? String(out.reason || '').slice(0, 240) : '',
      quick_replies: (Array.isArray(out.quick_replies) ? out.quick_replies : []).filter(q => typeof q === 'string' && q.trim()).slice(0, 4).map(q => q.slice(0, 40))
    });
  } catch (error) {
    if (error.name === 'TimeoutError') return fail(response, 504, 'timeout', 'Groq timed out.');
    // our own messages or the error type only: parse errors can quote the reply
    return fail(response, 502, 'unavailable', error instanceof SyntaxError ? 'reply was not valid JSON.' : error.message);
  }
}
