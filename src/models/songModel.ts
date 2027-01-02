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
  const { rows } = await db.query<{ month_ref: string }>(
    'SELECT DISTINCT month_ref FROM songs ORDER BY month_ref DESC'
  );
  return rows.map((row) => row.month_ref);
}

export async function listSongs(monthRef?: string): Promise<Song[]> {
  const db = await getDb();
  const { rows } = monthRef
    ? await db.query<Song>('SELECT * FROM songs WHERE month_ref = $1 ORDER BY id ASC', [monthRef])
    : await db.query<Song>('SELECT * FROM songs ORDER BY month_ref DESC, id ASC');
  return rows;
}

export async function getSongById(id: number): Promise<Song | undefined> {
  const db = await getDb();
  const { rows } = await db.query<Song>('SELECT * FROM songs WHERE id = $1', [id]);
  return rows[0];
}

function songValues(data: SongInput): (string | null)[] {
  return [
    data.title,
    data.moment,
    data.artist || null,
    data.musical_key || null,
    data.lyrics,
    data.youtube_url || null,
    data.month_ref,
    data.notes || null
  ];
}

export async function createSong(data: SongInput): Promise<Song> {
  const db = await getDb();
  const { rows } = await db.query<Song>(
    `INSERT INTO songs (title, moment, artist, musical_key, lyrics, youtube_url, month_ref, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    songValues(data)
  );
  return rows[0];
}

export async function updateSong(id: number, data: SongInput): Promise<Song | undefined> {
  const db = await getDb();
  const { rows } = await db.query<Song>(
    `UPDATE songs
     SET title = $1, moment = $2, artist = $3, musical_key = $4, lyrics = $5,
         youtube_url = $6, month_ref = $7, notes = $8, updated_at = NOW()
     WHERE id = $9
     RETURNING *`,
    [...songValues(data), id]
  );
  return rows[0];
}

export async function deleteSong(id: number): Promise<boolean> {
  const db = await getDb();
  const result = await db.query('DELETE FROM songs WHERE id = $1', [id]);
  return (result.rowCount ?? 0) > 0;
}
