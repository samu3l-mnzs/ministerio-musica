import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import sqlite3 from 'sqlite3';
import { open, Database } from 'sqlite';

let dbInstance: Database | null = null;

export async function getDb(): Promise<Database> {
  if (dbInstance) return dbInstance;

  const dataDir = path.join(process.cwd(), 'data');
  fs.mkdirSync(dataDir, { recursive: true });

  const db = await open({
    filename: path.join(dataDir, 'ministerio.db'),
    driver: sqlite3.Database
  });

  await db.exec('PRAGMA foreign_keys = ON;');

  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS songs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      moment TEXT NOT NULL,
      artist TEXT,
      musical_key TEXT,
      lyrics TEXT NOT NULL,
      youtube_url TEXT,
      month_ref TEXT NOT NULL,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS suggestions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      song_id INTEGER,
      author_name TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pendente',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (song_id) REFERENCES songs(id) ON DELETE SET NULL
    );
  `);

  const adminUser = (process.env.ADMIN_USER || 'admin').trim();
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

  if (!process.env.ADMIN_PASSWORD) {
    console.warn('AVISO: ADMIN_PASSWORD não definida no .env. Usando senha temporária "admin123".');
  }

  const existingAdmin = await db.get<{ id: number }>(
    'SELECT id FROM users WHERE username = ?',
    [adminUser]
  );

  if (!existingAdmin) {
    const hash = await bcrypt.hash(adminPassword, 10);
    await db.run(
      'INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)',
      [adminUser, hash, 'admin']
    );
  }

  const songCount = await db.get<{ total: number }>('SELECT COUNT(*) as total FROM songs');
  if (!songCount || songCount.total === 0) {
    const currentMonth = new Date().toISOString().slice(0, 7);
    await db.run(
      `INSERT INTO songs (title, moment, artist, musical_key, lyrics, youtube_url, month_ref, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'Exemplo de Canto (Edite no Painel ADM)',
        'Entrada',
        'Ministério Paroquial',
        'G',
        'Espaço reservado para a letra oficial que você cadastrar no painel do administrador.\n\nVocê pode editar ou excluir este item quando publicar o repertório do mês.',
        null,
        currentMonth,
        'Exemplo demonstrativo: inclua tom, andamento ou orientação de vozes aqui.'
      ]
    );
  }

  dbInstance = db;
  return db;
}