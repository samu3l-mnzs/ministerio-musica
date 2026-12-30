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
  return db.all<Suggestion[]>(
    `SELECT sg.*, s.title AS song_title, s.month_ref AS song_month_ref
     FROM suggestions sg
     LEFT JOIN songs s ON s.id = sg.song_id
     ORDER BY sg.created_at DESC, sg.id DESC`
  );
}

export async function createSuggestion(input: {
  song_id: number | null;
  author_name: string;
  message: string;
}): Promise<Suggestion> {
  const db = await getDb();
  const result = await db.run(
    'INSERT INTO suggestions (song_id, author_name, message) VALUES (?, ?, ?)',
    [input.song_id, input.author_name, input.message]
  );

  if (result.lastID === undefined) {
    throw new Error('Falha ao registrar sugestão.');
  }

  const created = await db.get<Suggestion>(
    `SELECT sg.*, s.title AS song_title, s.month_ref AS song_month_ref
     FROM suggestions sg
     LEFT JOIN songs s ON s.id = sg.song_id
     WHERE sg.id = ?`,
    [result.lastID]
  );
  if (!created) throw new Error('Sugestão criada não encontrada.');
  return created;
}

export async function updateSuggestionStatus(
  id: number,
  status: SuggestionStatus
): Promise<boolean> {
  const db = await getDb();
  const result = await db.run('UPDATE suggestions SET status = ? WHERE id = ?', [status, id]);
  return (result.changes ?? 0) > 0;
}

export async function deleteSuggestion(id: number): Promise<boolean> {
  const db = await getDb();
  const result = await db.run('DELETE FROM suggestions WHERE id = ?', [id]);
  return (result.changes ?? 0) > 0;
}