import type { VercelRequest, VercelResponse } from '@vercel/node';
import { COOKIE_NAME, verifySessionToken } from '../_lib/session.js';
import { getCookie, jsonResponse } from '../_lib/http.js';

export default function handler(req: VercelRequest, res: VercelResponse): void {
  if (req.method !== 'GET') {
    jsonResponse(res, 405, { error: 'Method not allowed' }, { Allow: 'GET' });
    return;
  }
  const token = getCookie(req, COOKIE_NAME);
  if (!verifySessionToken(token)) {
    jsonResponse(res, 401, { authenticated: false });
    return;
  }
  jsonResponse(res, 200, { authenticated: true });
}
