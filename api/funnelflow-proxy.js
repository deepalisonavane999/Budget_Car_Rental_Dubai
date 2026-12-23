// Vercel Serverless Function Proxy for FunnelFlow Lead API
// Keeps FUNNELFLOW_API_KEY strictly server-side, enforces path allowlist & CORS, and strips browser Origin/Referer.

function applyStrictCors(req, res) {
  const origin = req.headers.origin;
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, Authorization');

  if (!origin) {
    return true;
  }

  const reqHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase();
  const extraOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim().toLowerCase())
    .filter(Boolean);

  try {
    const parsedOrigin = new URL(origin);
    const isSameHost = reqHost && parsedOrigin.host.toLowerCase() === reqHost;
    const isExplicitlyAllowed = extraOrigins.includes(origin.toLowerCase());
    if (isSameHost || isExplicitlyAllowed) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      return true;
    }
  } catch {
    // malformed origin
  }

  return false;
}

function isAllowedFunnelFlowPath(method, cleanPath) {
  if (!cleanPath || cleanPath.includes('..')) return false;
  if (method === 'POST') {
    return cleanPath === 'api/integrations/leads';
  }
  if (method === 'GET') {
    return (
      cleanPath === 'api/integrations/leads' ||
      /^api\/integrations\/leads\/by-id\/[^/]+$/.test(cleanPath) ||
      /^api\/integrations\/leads\/[^/]+$/.test(cleanPath)
    );
  }
  return false;
}

export default async function handler(req, res) {
  const corsAllowed = applyStrictCors(req, res);
  if (!corsAllowed) {
    return res.status(403).json({ error: 'Origin not allowed' });
  }

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const apiKey = (process.env.FUNNELFLOW_API_KEY || '').trim();
  const baseUrl = (process.env.FUNNELFLOW_API_BASE_URL || 'https://funnelflow.agmcgroup.ae').replace(/\/+$/, '');

  if (!apiKey) {
    return res.status(500).json({
      error: 'Server configuration error: FUNNELFLOW_API_KEY is not configured.',
    });
  }

  try {
    let targetPath = '';
    if (req.query && req.query.path) {
      targetPath = Array.isArray(req.query.path) ? req.query.path.join('/') : req.query.path;
    } else {
      targetPath = (req.url || '').replace(/^\/(api\/funnelflow-proxy|funnelflow-api)\/?/, '').split('?')[0];
    }

    const cleanPath = targetPath.replace(/^\/+|\/+$/g, '');
    if (!isAllowedFunnelFlowPath(req.method, cleanPath)) {
      return res.status(403).json({ error: 'Endpoint or method not allowed' });
    }

    const forwardParams = new URLSearchParams();
    if (req.query && Object.keys(req.query).length > 0) {
      for (const [key, val] of Object.entries(req.query)) {
        if (key === 'path' || val === undefined) continue;
        if (Array.isArray(val)) {
          val.forEach((v) => forwardParams.append(key, String(v)));
        } else {
          forwardParams.append(key, String(val));
        }
      }
    } else if (req.url && req.url.includes('?')) {
      const parsed = new URL(req.url, 'http://localhost');
      parsed.searchParams.forEach((val, key) => {
        if (key !== 'path') forwardParams.append(key, val);
      });
    }

    const qs = forwardParams.toString();
    const targetUrl = `${baseUrl}/${cleanPath}${qs ? `?${qs}` : ''}`;
    const targetHost = new URL(baseUrl).host;

    const headers = {
      'Content-Type': req.headers['content-type'] || 'application/json',
      'Host': targetHost,
      'User-Agent': 'PostmanRuntime/7.39.0',
      'X-API-Key': apiKey,
    };

    const fetchOptions = {
      method: req.method,
      headers,
    };

    if (req.method !== 'GET' && req.method !== 'HEAD' && req.body) {
      fetchOptions.body = typeof req.body === 'object' ? JSON.stringify(req.body) : req.body;
    }

    const upstreamResponse = await fetch(targetUrl, fetchOptions);

    res.status(upstreamResponse.status);

    const contentType = upstreamResponse.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const json = await upstreamResponse.json().catch(() => null);
      return res.json(json);
    }

    const text = await upstreamResponse.text();
    return res.send(text);
  } catch (err) {
    console.error('FunnelFlow proxy error:', err);
    return res.status(500).json({ error: err.message || 'FunnelFlow proxy server error' });
  }
}
