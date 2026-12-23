// Vercel Serverless Function Proxy for Speed ERP (Customer Portal API)
// Keeps SPEED_API_KEY and SPEED_API_CODE strictly server-side and enforces an endpoint allowlist.

const ALLOWED_SPEED_ENDPOINTS = new Set([
  // Fetch APIs
  'GetCustomerDetailByEmailOrMobileNo',
  'GetVouchers',
  'GetInvoice',
  'GetDeposit',
  'GetTrafficFines',
  'GetVehicles',
  'GetStatementOfAccounts',
  'GetBookingByDifferentFilters',
  'GetAgreementByDifferentFilters',
  'GetAccident',
  'LoadTariff',
  'GetSalikTolls',
  'GetDarbTolls',
  // Transaction APIs
  'CreateBooking',
  'UpdateBooking',
  'CancelBooking',
  'UpdateCustomerContactCards',
  'ConfirmBooking',
  'CreateContact',
  'UpdateContact',
  // Reference APIs
  'GetLocations',
  'GetChargesSettings',
  'GetVehicleGroups',
  'GetMakeAndModel',
  'GetVehicleSpecification',
]);

function applyStrictCors(req, res) {
  const origin = req.headers.origin;
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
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

export default async function handler(req, res) {
  const corsAllowed = applyStrictCors(req, res);
  if (!corsAllowed) {
    return res.status(403).json({ success: false, error: 'Origin not allowed', result: null });
  }

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed', result: null });
  }

  const baseUrl =
    process.env.SPEED_API_BASE_URL ||
    'https://speedapi-budgetgensys-grgacxg8grhvh2cs.uaenorth-01.azurewebsites.net/api/';
  const rawCode = (process.env.SPEED_API_CODE || '').trim();
  const apiKey = (process.env.SPEED_API_KEY || '').trim();

  if (!rawCode || !apiKey) {
    return res.status(500).json({
      success: false,
      error: 'Server configuration error: SPEED_API_KEY and SPEED_API_CODE must be configured.',
      result: null,
    });
  }

  try {
    let targetPath = '';
    if (req.query && req.query.path) {
      targetPath = Array.isArray(req.query.path) ? req.query.path.join('/') : req.query.path;
    } else {
      targetPath = (req.url || '').replace(/^\/(api\/speed-proxy|speed-api)\/?/, '').split('?')[0];
    }

    const endpoint = targetPath.replace(/^\/+|\/+$/g, '');
    if (!ALLOWED_SPEED_ENDPOINTS.has(endpoint)) {
      return res.status(403).json({
        success: false,
        error: `Endpoint "${endpoint}" is not allowed.`,
        result: null,
      });
    }

    const cleanBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
    const cleanCode = rawCode.replace(/^\?code=/i, '');
    const targetUrl = `${cleanBase}${endpoint}?code=${encodeURIComponent(cleanCode)}`;

    const upstreamResponse = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'ApiKey': apiKey,
      },
      body: JSON.stringify(req.body ?? {}),
    });

    res.status(upstreamResponse.status);

    const contentType = upstreamResponse.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const json = await upstreamResponse.json().catch(() => null);
      return res.json(json);
    }

    const text = await upstreamResponse.text();
    return res.send(text);
  } catch (err) {
    console.error('Speed proxy error:', err);
    return res.status(500).json({
      success: false,
      error: err.message || 'Speed proxy server error',
      result: null,
    });
  }
}
