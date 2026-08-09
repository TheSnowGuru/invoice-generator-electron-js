import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getAuthConfigStatus, verifyLoginPassword } from '../_lib/password.js';
import { createSessionToken, sessionCookieHeader } from '../_lib/session.js';
import { jsonResponse, readJsonBody } from '../_lib/http.js';

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  try {
    if (req.method !== 'POST') {
      jsonResponse(res, 405, { error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' }, {
        Allow: 'POST',
      });
      return;
    }

    const { password } = readJsonBody<{ password?: string }>(req);
    if (!password || typeof password !== 'string') {
      jsonResponse(res, 400, { error: 'Password is required', code: 'MISSING_PASSWORD' });
      return;
    }

    const config = getAuthConfigStatus();
    if (!config.canAuthenticate) {
      jsonResponse(res, 503, {
        error: 'Sign-in is not configured on the server.',
        code: 'AUTH_NOT_CONFIGURED',
        hint: config.hint,
        checks: config.checks,
      });
      return;
    }

    const verified = await verifyLoginPassword(password);
    if (!verified.ok) {
      jsonResponse(res, 401, {
        error:
          verified.reason === 'kv_mismatch'
            ? 'Incorrect password. (A stored password in Vercel KV may override ACCESS_PASSWORD — update it in Settings → Web access or clear KV.)'
            : 'Incorrect password.',
        code: 'WRONG_PASSWORD',
        passwordSource: verified.passwordSource,
      });
      return;
    }

    let token: string;
    try {
      token = createSessionToken();
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Session error';
      jsonResponse(res, 503, {
        error: 'Could not create a session.',
        code: 'SESSION_SECRET_INVALID',
        hint: message.includes('SESSION_SECRET')
          ? 'Set SESSION_SECRET in Vercel (min 16 characters), redeploy, then try again.'
          : message,
      });
      return;
    }

    res.setHeader('Set-Cookie', sessionCookieHeader(token));
    jsonResponse(res, 200, { ok: true });
  } catch (e) {
    console.error('login handler error', e);
    jsonResponse(res, 500, {
      error: 'Sign-in failed due to a server error.',
      code: 'SERVER_ERROR',
      hint:
        e instanceof Error
          ? e.message
          : 'Check Vercel → Project → Logs for this deployment.',
    });
  }
}
