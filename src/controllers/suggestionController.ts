import { Request, Response } from 'express';
import { getSongById } from '../models/songModel';
import {
  createSuggestion,
  deleteSuggestion,
  listSuggestions,
  SuggestionStatus,
  updateSuggestionStatus
} from '../models/suggestionModel';

const VALID_STATUS: SuggestionStatus[] = ['pendente', 'lida', 'aprovada'];

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 && id <= 2147483647 ? id : null;
}

export async function getAll(_req: Request, res: Response): Promise<void> {
  const suggestions = await listSuggestions();
  res.json(suggestions);
}

export async function create(req: Request, res: Response): Promise<void> {
  const author_name = String(req.body?.author_name || '').trim();
  const message = String(req.body?.message || '').trim();
  const rawSongId = req.body?.song_id;

  if (author_name.length < 2 || author_name.length > 80) {
    res.status(400).json({ error: 'Informe seu nome (entre 2 e 80 caracteres).' });
    return;
  }

  if (message.length < 5 || message.length > 1000) {
    res.status(400).json({ error: 'Escreva uma sugestão entre 5 e 1000 caracteres.' });
    return;
  }

  let songId: number | null = null;
  if (rawSongId !== undefined && rawSongId !== null && String(rawSongId).trim() !== '') {
    const parsed = parseId(String(rawSongId));
    if (!parsed) {
      res.status(400).json({ error: 'Música selecionada inválida.' });
      return;
    }
    const existing = await getSongById(parsed);
    if (!existing) {
      res.status(404).json({ error: 'Música selecionada não existe mais.' });
      return;
    }
    songId = parsed;
  }

  const created = await createSuggestion({ song_id: songId, author_name, message });
  res.status(201).json({
    message: 'Sugestão enviada com sucesso! Obrigado pela contribuição.',
    suggestion: created
  });
}

export async function updateStatus(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.id);
  const status = String(req.body?.status || '') as SuggestionStatus;

  if (!id) {
    res.status(400).json({ error: 'ID inválido.' });
    return;
  }
  if (!VALID_STATUS.includes(status)) {
    res.status(400).json({ error: 'Status inválido. Use: pendente, lida ou aprovada.' });
    return;
  }

  const updated = await updateSuggestionStatus(id, status);
  if (!updated) {
    res.status(404).json({ error: 'Sugestão não encontrada.' });
    return;
  }
  res.json({ message: 'Status atualizado.', status });
}

export async function remove(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'ID inválido.' });
    return;
  }
  const deleted = await deleteSuggestion(id);
  if (!deleted) {
    res.status(404).json({ error: 'Sugestão não encontrada.' });
    return;
  }
  res.json({ message: 'Sugestão removida.' });
}