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

import mysql from 'mysql2/promise';

let pool: mysql.Pool | null = null;

export function getPool(): mysql.Pool {
  if (pool) return pool;

  const host = process.env.DB_HOST;
  const port = process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : 3306;
  const user = process.env.DB_USER;
  const password = process.env.DB_PASSWORD;
  const database = process.env.DB_NAME;

  if (!host || !user || !database) {
    throw new Error('Database is not configured. Set DB_HOST, DB_USER, DB_NAME.');
  }

  pool = mysql.createPool({
    host,
    port,
    user,
    password: password ?? undefined,
    database,
    connectionLimit: 10,
  });

  return pool;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DB_HOST && process.env.DB_USER && process.env.DB_NAME);
}

export async function query(sql: string, params?: unknown[]): Promise<mysql.RowDataPacket[]> {
  const pool = getPool();
  const [rows] = await pool.query(sql, (params ?? []) as any);
  return rows as mysql.RowDataPacket[];
}

export async function queryOne(sql: string, params?: unknown[]): Promise<mysql.RowDataPacket | null> {
  const rows = await query(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

export async function execute(sql: string, params?: unknown[]): Promise<mysql.ResultSetHeader> {
  const pool = getPool();
  const [result] = await pool.execute(sql, (params ?? []) as any);
  return result as mysql.ResultSetHeader;
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
