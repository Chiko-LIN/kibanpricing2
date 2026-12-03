// Runs the Netlify-style handlers (event -> {statusCode, headers, body}) as Vercel Node functions,
// so the business logic lives in one place (netlify/functions/*).
module.exports = (handler) => async (req, res) => {
  let body = req.body;
  if (body && typeof body === 'object') body = JSON.stringify(body); // Vercel pre-parses JSON bodies
  const event = {
    httpMethod: req.method,
    queryStringParameters: req.query || {},
    headers: req.headers || {},
    body: typeof body === 'string' ? body : '',
    path: req.url
  };
  try {
    const out = await handler(event, {});
    Object.entries(out.headers || {}).forEach(([k, v]) => res.setHeader(k, v));
    res.status(out.statusCode || 200).send(out.body || '');
  } catch (e) {
    console.error('Unhandled function error:', e);
    res.status(500).json({ error: 'Internal error' });
  }
};
