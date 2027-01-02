// Copia músicas e sugestões de data/ministerio.db para o PostgreSQL.
// Uso: npm run migrar   (requer Node 22.13+ e o build já feito)
import 'dotenv/config';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import database from '../dist/database.js';

const file = 'data/ministerio.db';
if (!fs.existsSync(file)) {
  console.error(`Arquivo ${file} não encontrado: não há o que migrar.`);
  process.exit(1);
}

const sqlite = new DatabaseSync(file, { readOnly: true });
const pool = await database.getDb();
const client = await pool.connect();

const tables = {
  songs: ['id', 'title', 'moment', 'artist', 'musical_key', 'lyrics', 'youtube_url', 'month_ref', 'notes', 'created_at', 'updated_at'],
  suggestions: ['id', 'song_id', 'author_name', 'message', 'status', 'created_at']
};
// O SQLite grava datas em UTC sem indicar o fuso
const toUtc = (column, value) => (column.endsWith('_at') && value ? `${value}Z` : value);

try {
  await client.query('BEGIN');

  const existing = await client.query('SELECT title FROM songs');
  const onlyExample = existing.rows.every((r) => r.title.startsWith('Exemplo de Canto'));
  const sugs = await client.query('SELECT 1 FROM suggestions LIMIT 1');
  if (!onlyExample || sugs.rowCount) {
    throw new Error('O PostgreSQL já tem dados. Migração cancelada para não sobrescrever nada.');
  }
  await client.query('DELETE FROM songs');

  for (const [table, columns] of Object.entries(tables)) {
    const rows = sqlite.prepare(`SELECT ${columns.join(', ')} FROM ${table}`).all();
    const params = columns.map((_, i) => `$${i + 1}`).join(', ');
    for (const row of rows) {
      await client.query(
        `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${params})`,
        columns.map((c) => toUtc(c, row[c]))
      );
    }
    await client.query(
      `SELECT setval(pg_get_serial_sequence('${table}', 'id'), COALESCE(MAX(id), 0) + 1, false) FROM ${table}`
    );
    console.log(`${table}: ${rows.length} registro(s) copiado(s).`);
  }

  await client.query('COMMIT');
  console.log('Migração concluída.');
} catch (err) {
  await client.query('ROLLBACK');
  console.error(err.message);
  process.exitCode = 1;
} finally {
  client.release();
  sqlite.close();
  await database.closeDb();
}
