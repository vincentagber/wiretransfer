/**
 * ============================================================
 * PROJECT: WireTransfer
 *
 * ORIGINAL AUTHOR: Vincent Agber
 * GITHUB: https://github.com/vincentagber
 * REPOSITORY: https://github.com/vincentagber/wiretransfer
 *
 * COPYRIGHT: © 2026 Vincent Agber
 * ALL RIGHTS RESERVED.
 *
 * This software is the intellectual property of Vincent Agber.
 *
 * Unauthorized reproduction, redistribution, or modification
 * of this software is prohibited except as expressly permitted
 * by the applicable licence or written authorization.
 *
 * For licensing and modification permissions, contact:
 * vincentagber74@gmail.com
 *
 * ============================================================
 */

import { cookies } from 'next/headers';
import { queryOne, execute } from './db';

export interface AuthUser {
  id: string;
  email: string | null;
}

export function isAuthConfigured(): boolean {
  return Boolean(process.env.DB_HOST && process.env.DB_USER && process.env.DB_NAME);
}

export async function getAuthenticatedUser(): Promise<AuthUser | null> {
  if (!isAuthConfigured()) return null;

  const cookieStore = cookies();
  const sessionToken = cookieStore.get('wt_session')?.value;
  if (!sessionToken) return null;

  try {
    const row = await queryOne(
      `SELECT u.id, u.email FROM users u
       JOIN sessions s ON s.user_id = u.id
       WHERE s.id = ? AND s.expires_at > NOW()
       LIMIT 1`,
      [sessionToken]
    );
    if (!row) return null;
    return { id: String(row.id), email: row.email ? String(row.email) : null };
  } catch {
    return null;
  }
}

export async function createSession(userId: string, expiresInMs: number): Promise<string> {
  const sessionId = `sess_${Buffer.from(crypto.randomUUID().replace(/-/g, '')).toString('base64url')}`;
  const expiresAt = new Date(Date.now() + expiresInMs).toISOString();
  await execute(
    `INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)`,
    [sessionId, userId, expiresAt]
  );
  return sessionId;
}

export async function destroySession(sessionToken: string): Promise<void> {
  await execute(`DELETE FROM sessions WHERE id = ?`, [sessionToken]);
}

export async function getUserByEmail(email: string): Promise<AuthUser | null> {
  if (!isAuthConfigured()) return null;
  const row = await queryOne(`SELECT id, email FROM users WHERE email = ? LIMIT 1`, [email]);
  if (!row) return null;
  return { id: String(row.id), email: row.email ? String(row.email) : null };
}

export async function createUser(email: string, passwordHash: string): Promise<string> {
  const id = `user_${Buffer.from(crypto.randomUUID().replace(/-/g, '')).toString('base64url')}`;
  await execute(
    `INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, NOW())`,
    [id, email, passwordHash]
  );
  return id;
}

export async function verifyUserPassword(email: string, passwordHash: string): Promise<boolean> {
  const row = await queryOne(`SELECT password_hash FROM users WHERE email = ? LIMIT 1`, [email]);
  if (!row) return false;
  return String(row.password_hash) === passwordHash;
}
