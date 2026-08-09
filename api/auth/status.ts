import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getAuthConfigStatus } from '../_lib/password.js';
import { jsonResponse } from '../_lib/http.js';

/** Public diagnostics (no secrets). Use when login fails. */
export default function handler(req: VercelRequest, res: VercelResponse): void {
  try {
    if (req.method !== 'GET') {
      jsonResponse(res, 405, { error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' }, {
        Allow: 'GET',
      });
      return;
    }
    const status = getAuthConfigStatus();
    jsonResponse(res, 200, { ok: status.canAuthenticate, ...status });
  } catch (e) {
    console.error('status handler error', e);
    jsonResponse(res, 500, {
      ok: false,
      error: 'Could not read auth status',
      code: 'SERVER_ERROR',
      hint: e instanceof Error ? e.message : undefined,
    });
  }
}
