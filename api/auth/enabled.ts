import type { VercelRequest, VercelResponse } from '@vercel/node';
import { jsonResponse } from '../_lib/http.js';

/** Public: tells the SPA that server-side auth is available (no secrets). */
export default function handler(req: VercelRequest, res: VercelResponse): void {
  try {
    if (req.method !== 'GET') {
      jsonResponse(res, 405, { error: 'Method not allowed' }, { Allow: 'GET' });
      return;
    }
    jsonResponse(res, 200, { enabled: true });
  } catch (e) {
    console.error('enabled handler error', e);
    jsonResponse(res, 500, {
      enabled: false,
      error: 'Server error',
      hint: e instanceof Error ? e.message : undefined,
    });
  }
}
