import { getDb } from '../database';

export interface Song {
  id: number;
  title: string;
  moment: string;
  artist: string | null;
  musical_key: string | null;
  lyrics: string;
  youtube_url: string | null;
  month_ref: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface SongInput {
  title: string;
  moment: string;
  artist?: string | null;
  musical_key?: string | null;
  lyrics: string;
  youtube_url?: string | null;
  month_ref: string;
  notes?: string | null;
}

export async function getAvailableMonths(): Promise<string[]> {
  const db = await getDb();
  const rows = await db.all<{ month_ref: string }[]>(
    'SELECT DISTINCT month_ref FROM songs ORDER BY month_ref DESC'
  );
  return rows.map((row) => row.month_ref);
}

export async function listSongs(monthRef?: string): Promise<Song[]> {
  const db = await getDb();
  if (monthRef) {
    return db.all<Song[]>(
      'SELECT * FROM songs WHERE month_ref = ? ORDER BY id ASC',
      [monthRef]
    );
  }
  return db.all<Song[]>('SELECT * FROM songs ORDER BY month_ref DESC, id ASC');
}

export async function getSongById(id: number): Promise<Song | undefined> {
  const db = await getDb();
  return db.get<Song>('SELECT * FROM songs WHERE id = ?', [id]);
}

export async function createSong(data: SongInput): Promise<Song> {
  const db = await getDb();
  const result = await db.run(
    `INSERT INTO songs (title, moment, artist, musical_key, lyrics, youtube_url, month_ref, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.title,
      data.moment,
      data.artist || null,
      data.musical_key || null,
      data.lyrics,
      data.youtube_url || null,
      data.month_ref,
      data.notes || null
    ]
  );

  if (result.lastID === undefined) {
    throw new Error('Falha ao criar música.');
  }
  const created = await getSongById(result.lastID);
  if (!created) throw new Error('Música criada não encontrada.');
  return created;
}

export async function updateSong(id: number, data: SongInput): Promise<Song | undefined> {
  const db = await getDb();
  const result = await db.run(
    `UPDATE songs
     SET title = ?, moment = ?, artist = ?, musical_key = ?, lyrics = ?,
         youtube_url = ?, month_ref = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [
      data.title,
      data.moment,
      data.artist || null,
      data.musical_key || null,
      data.lyrics,
      data.youtube_url || null,
      data.month_ref,
      data.notes || null,
      id
    ]
  );

  if ((result.changes ?? 0) === 0) return undefined;
  return getSongById(id);
}

export async function deleteSong(id: number): Promise<boolean> {
  const db = await getDb();
  const result = await db.run('DELETE FROM songs WHERE id = ?', [id]);
  return (result.changes ?? 0) > 0;
}