// Vercel Serverless Function Proxy for CXPulse API
// Solves HTTP 403 Forbidden caused by WAF/Cloudflare blocking browser Origin & Referer headers

export default async function handler(req, res) {
  // CORS configuration
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, X-API-Key, Authorization'
  );

  // Handle browser preflight OPTIONS request
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    // Extract target API path (e.g., api/integration/v1/tickets)
    let targetPath = '';
    if (req.query && req.query.path) {
      targetPath = Array.isArray(req.query.path) ? req.query.path.join('/') : req.query.path;
    } else {
      targetPath = (req.url || '').replace(/^\/(api\/cxpulse-proxy|cxpulse-api)\/?/, '').split('?')[0];
    }

    const cleanPath = targetPath.replace(/^\/+/, '');

    // Forward all query parameters except internal rewrite 'path' (e.g. ?customerPhone=...)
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
    const targetUrl = `https://cxpulse.agmcgroup.ae/${cleanPath}${qs ? `?${qs}` : ''}`;

    // Clean headers: remove Origin & Referer, spoof Host & User-Agent (matches vite.config.ts local proxy)
    const headers = {
      'Content-Type': req.headers['content-type'] || 'application/json',
      'Host': 'cxpulse.agmcgroup.ae',
      'User-Agent': 'PostmanRuntime/7.39.0',
    };

    if (req.headers['x-api-key']) {
      headers['X-API-Key'] = req.headers['x-api-key'];
    }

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
    } else {
      const text = await upstreamResponse.text();
      return res.send(text);
    }
  } catch (err) {
    console.error('CXPulse proxy error:', err);
    return res.status(500).json({ error: err.message || 'CXPulse proxy server error' });
  }
}
