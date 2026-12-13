import { pool, querySql } from '../config/db.js';

function wrap(client) {
  async function query(sql, params) {
    try {
      return await querySql(client, sql, params);
    } catch (error) {
      if (error.code !== '23505') throw error;
      throw Object.assign(new Error('Duplicate value', { cause: error }), { code: 'DUP' });
    }
  }
  return {
    forUpdate: ' FOR UPDATE',
    async all(sql, params) {
      return (await query(sql, params)).rows;
    },
    async one(sql, params) {
      return (await query(sql, params)).rows[0] ?? null;
    },
    async run(sql, params) {
      return { changes: (await query(sql, params)).rowCount };
    },
  };
}

export function createPlacementDb() {
  return {
    ...wrap(pool),
    async tx(fn) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await fn(wrap(client));
        await client.query('COMMIT');
        return result;
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw error;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}
