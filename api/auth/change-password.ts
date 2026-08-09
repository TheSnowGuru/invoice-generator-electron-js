import type { VercelRequest, VercelResponse } from '@vercel/node';
import { hashPassword, updatePasswordHash, verifyLoginPassword } from '../_lib/password.js';
import { COOKIE_NAME, verifySessionToken } from '../_lib/session.js';
import { getCookie, jsonResponse, readJsonBody } from '../_lib/http.js';

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    jsonResponse(res, 405, { error: 'Method not allowed' }, { Allow: 'POST' });
    return;
  }

  const token = getCookie(req, COOKIE_NAME);
  if (!verifySessionToken(token)) {
    jsonResponse(res, 401, { error: 'Unauthorized' });
    return;
  }

  const { currentPassword, newPassword } = readJsonBody<{
    currentPassword?: string;
    newPassword?: string;
  }>(req);

  if (!currentPassword || !newPassword || typeof newPassword !== 'string') {
    jsonResponse(res, 400, { error: 'Current and new password are required' });
    return;
  }
  if (newPassword.length < 6) {
    jsonResponse(res, 400, { error: 'New password must be at least 6 characters' });
    return;
  }

  const verified = await verifyLoginPassword(currentPassword);
  if (!verified.ok) {
    jsonResponse(res, 401, { error: 'Current password is incorrect', code: 'WRONG_PASSWORD' });
    return;
  }

  const nextHash = await hashPassword(newPassword);
  const updated = await updatePasswordHash(nextHash);
  if (!updated.ok) {
    jsonResponse(res, 503, { error: updated.error });
    return;
  }

  jsonResponse(res, 200, { ok: true });
}
