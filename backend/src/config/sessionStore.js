import session from 'express-session';
import { pool } from './db.js';

const DEFAULT_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

/**
 * Persistent MySQL / TiDB session store reusing the shared mysql2/promise pool.
 * Keeps student and admin sessions intact across Vercel serverless invocations.
 */
export class MySQLSessionStore extends session.Store {
  constructor(options = {}) {
    super();
    this.tableName = options.tableName || 'sessions';
    this.lastPrunedAt = 0;
  }

  _resolveExpirySeconds(sess) {
    if (sess?.cookie?.expires) {
      const ms = new Date(sess.cookie.expires).getTime();
      if (!isNaN(ms)) return Math.floor(ms / 1000);
    }
    const maxAgeMs = typeof sess?.cookie?.maxAge === 'number'
      ? sess.cookie.maxAge
      : DEFAULT_TTL_SECONDS * 1000;
    return Math.floor((Date.now() + maxAgeMs) / 1000);
  }

  async get(sid, callback) {
    try {
      const nowSec = Math.floor(Date.now() / 1000);
      const [rows] = await pool.query(
        `SELECT sess FROM \`${this.tableName}\` WHERE sid = ? AND expires > ? LIMIT 1`,
        [sid, nowSec]
      );
      if (rows.length === 0) {
        return callback(null, null);
      }
      const parsed = typeof rows[0].sess === 'string' ? JSON.parse(rows[0].sess) : rows[0].sess;
      return callback(null, parsed);
    } catch (err) {
      return callback(err);
    }
  }

  async set(sid, sess, callback) {
    try {
      const expires = this._resolveExpirySeconds(sess);
      const serialized = JSON.stringify(sess);
      await pool.query(
        `INSERT INTO \`${this.tableName}\` (sid, expires, sess)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE expires = VALUES(expires), sess = VALUES(sess)`,
        [sid, expires, serialized]
      );

      // Opportunistic expired-session pruning (at most once every 15 minutes)
      const nowMs = Date.now();
      if (nowMs - this.lastPrunedAt > 15 * 60 * 1000) {
        this.lastPrunedAt = nowMs;
        pool.query(`DELETE FROM \`${this.tableName}\` WHERE expires <= ?`, [Math.floor(nowMs / 1000)]).catch(() => {});
      }

      return callback?.(null);
    } catch (err) {
      return callback?.(err);
    }
  }

  async touch(sid, sess, callback) {
    try {
      const expires = this._resolveExpirySeconds(sess);
      await pool.query(
        `UPDATE \`${this.tableName}\` SET expires = ? WHERE sid = ?`,
        [expires, sid]
      );
      return callback?.(null);
    } catch (err) {
      return callback?.(err);
    }
  }

  async destroy(sid, callback) {
    try {
      await pool.query(`DELETE FROM \`${this.tableName}\` WHERE sid = ?`, [sid]);
      return callback?.(null);
    } catch (err) {
      return callback?.(err);
    }
  }
}
