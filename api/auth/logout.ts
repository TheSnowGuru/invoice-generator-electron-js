import type { VercelRequest, VercelResponse } from '@vercel/node';
import { clearSessionCookieHeader } from '../_lib/session.js';
import { jsonResponse } from '../_lib/http.js';

export default function handler(req: VercelRequest, res: VercelResponse): void {
  if (req.method !== 'POST') {
    jsonResponse(res, 405, { error: 'Method not allowed' }, { Allow: 'POST' });
    return;
  }
  res.setHeader('Set-Cookie', clearSessionCookieHeader());
  jsonResponse(res, 200, { ok: true });
}
