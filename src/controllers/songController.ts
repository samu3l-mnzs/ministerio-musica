import { Request, Response } from 'express';
import {
  createSong,
  deleteSong,
  getAvailableMonths,
  getSongById,
  listSongs,
  SongInput,
  updateSong
} from '../models/songModel';

const MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 && id <= 2147483647 ? id : null;
}

function validateSongBody(body: Record<string, unknown>): { data?: SongInput; error?: string } {
  const title = String(body?.title || '').trim();
  const moment = String(body?.moment || '').trim();
  const lyrics = String(body?.lyrics || '').trim();
  const month_ref = String(body?.month_ref || '').trim();
  const artist = String(body?.artist || '').trim();
  const musical_key = String(body?.musical_key || '').trim();
  const youtube_url = String(body?.youtube_url || '').trim();
  const notes = String(body?.notes || '').trim();

  if (!title || !moment || !lyrics || !month_ref) {
    return { error: 'Título, momento litúrgico, mês e letra são obrigatórios.' };
  }

  if (!MONTH_REGEX.test(month_ref)) {
    return { error: 'O mês deve estar no formato AAAA-MM (ex.: 2027-01).' };
  }

  if (youtube_url && !/^https?:\/\//i.test(youtube_url)) {
    return { error: 'O link do YouTube deve começar com http:// ou https://.' };
  }

  return {
    data: {
      title,
      moment,
      lyrics,
      month_ref,
      artist: artist || null,
      musical_key: musical_key || null,
      youtube_url: youtube_url || null,
      notes: notes || null
    }
  };
}

export async function getMonths(_req: Request, res: Response): Promise<void> {
  const months = await getAvailableMonths();
  res.json(months);
}

export async function getAll(req: Request, res: Response): Promise<void> {
  const month = typeof req.query.month === 'string' ? req.query.month.trim() : undefined;
  if (month && !MONTH_REGEX.test(month)) {
    res.status(400).json({ error: 'Filtro de mês inválido.' });
    return;
  }
  const songs = await listSongs(month);
  res.json(songs);
}

export async function getOne(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'ID inválido.' });
    return;
  }
  const song = await getSongById(id);
  if (!song) {
    res.status(404).json({ error: 'Música não encontrada.' });
    return;
  }
  res.json(song);
}

export async function create(req: Request, res: Response): Promise<void> {
  const { data, error } = validateSongBody(req.body || {});
  if (error || !data) {
    res.status(400).json({ error });
    return;
  }
  const song = await createSong(data);
  res.status(201).json(song);
}

export async function update(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'ID inválido.' });
    return;
  }
  const { data, error } = validateSongBody(req.body || {});
  if (error || !data) {
    res.status(400).json({ error });
    return;
  }
  const updated = await updateSong(id, data);
  if (!updated) {
    res.status(404).json({ error: 'Música não encontrada.' });
    return;
  }
  res.json(updated);
}

export async function remove(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'ID inválido.' });
    return;
  }
  const deleted = await deleteSong(id);
  if (!deleted) {
    res.status(404).json({ error: 'Música não encontrada.' });
    return;
  }
  res.json({ message: 'Música excluída com sucesso.' });
}