// Shared review comments for the mock screens.
// Stored in a Redis database (Upstash, added from the Vercel dashboard: Storage -> Upstash for Redis).
// Vercel puts the database address and token into KV_REST_API_URL / KV_REST_API_TOKEN
// (or UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN) when the database is connected to the project.
//
//   GET    /api/comments          -> [thread, thread, ...]
//   PUT    /api/comments          body: one thread  -> saves (adds or replaces) it
//   DELETE /api/comments?id=...   -> removes one thread

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const HASH = "cbi-hr-comments";

async function redis(cmd) {
  const r = await fetch(URL_, { method: "POST", headers: { Authorization: "Bearer " + TOKEN, "Content-Type": "application/json" }, body: JSON.stringify(cmd) });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(j.error || "Redis error " + r.status);
  return j.result;
}

async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") return JSON.parse(req.body);
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
}

const ID = /^[a-z0-9]{4,40}$/i;

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!URL_ || !TOKEN) return res.status(503).json({ error: "No comment database is connected to this Vercel project yet." });
  try {
    if (req.method === "GET") {
      const flat = (await redis(["HGETALL", HASH])) || [];
      const out = [];
      for (let i = 1; i < flat.length; i += 2) { try { out.push(JSON.parse(flat[i])); } catch (e) {} }
      out.sort((a, b) => (a.at || 0) - (b.at || 0));
      return res.status(200).json(out);
    }
    if (req.method === "PUT") {
      const c = await readBody(req);
      if (!c || !ID.test(c.id || "") || typeof c.text !== "string" || !Array.isArray(c.replies)) return res.status(400).json({ error: "Not a valid comment." });
      const json = JSON.stringify(c);
      if (json.length > 50000) return res.status(413).json({ error: "Comment is too long." });
      await redis(["HSET", HASH, c.id, json]);
      return res.status(200).json({ ok: true });
    }
    if (req.method === "DELETE") {
      const id = (req.query && req.query.id) || new URL(req.url, "http://x").searchParams.get("id");
      if (!ID.test(id || "")) return res.status(400).json({ error: "Missing id." });
      await redis(["HDEL", HASH, id]);
      return res.status(200).json({ ok: true });
    }
    res.setHeader("Allow", "GET, PUT, DELETE");
    return res.status(405).json({ error: "Method not allowed." });
  } catch (e) {
    return res.status(500).json({ error: String(e.message || e) });
  }
};
