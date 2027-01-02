import { getDb } from '../database';

export type SuggestionStatus = 'pendente' | 'lida' | 'aprovada';

export interface Suggestion {
  id: number;
  song_id: number | null;
  author_name: string;
  message: string;
  status: SuggestionStatus;
  created_at: string;
  song_title?: string | null;
  song_month_ref?: string | null;
}

export async function listSuggestions(): Promise<Suggestion[]> {
  const db = await getDb();
  const { rows } = await db.query<Suggestion>(
    `SELECT sg.*, s.title AS song_title, s.month_ref AS song_month_ref
     FROM suggestions sg
     LEFT JOIN songs s ON s.id = sg.song_id
     ORDER BY sg.created_at DESC, sg.id DESC`
  );
  return rows;
}

export async function createSuggestion(input: {
  song_id: number | null;
  author_name: string;
  message: string;
}): Promise<Suggestion> {
  const db = await getDb();
  const { rows } = await db.query<Suggestion>(
    `WITH nova AS (
       INSERT INTO suggestions (song_id, author_name, message) VALUES ($1, $2, $3)
       RETURNING *
     )
     SELECT nova.*, s.title AS song_title, s.month_ref AS song_month_ref
     FROM nova
     LEFT JOIN songs s ON s.id = nova.song_id`,
    [input.song_id, input.author_name, input.message]
  );
  return rows[0];
}

export async function updateSuggestionStatus(
  id: number,
  status: SuggestionStatus
): Promise<boolean> {
  const db = await getDb();
  const result = await db.query('UPDATE suggestions SET status = $1 WHERE id = $2', [status, id]);
  return (result.rowCount ?? 0) > 0;
}

export async function deleteSuggestion(id: number): Promise<boolean> {
  const db = await getDb();
  const result = await db.query('DELETE FROM suggestions WHERE id = $1', [id]);
  return (result.rowCount ?? 0) > 0;
}
