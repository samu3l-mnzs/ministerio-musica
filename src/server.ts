import 'dotenv/config';
import path from 'path';
import express, { Request, Response, NextFunction } from 'express';
import { getDb } from './database';
import authRoutes from './routes/authRoutes';
import songRoutes from './routes/songRoutes';
import suggestionRoutes from './routes/suggestionRoutes';

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const publicDir = path.join(process.cwd(), 'public');

app.use(express.json({ limit: '1mb' }));
app.use(express.static(publicDir));

app.use('/api/auth', authRoutes);
app.use('/api/songs', songRoutes);
app.use('/api/suggestions', suggestionRoutes);

app.get('/admin', (_req: Request, res: Response) => {
  res.sendFile(path.join(publicDir, 'admin.html'));
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'Erro interno no servidor.' });
});

async function start(): Promise<void> {
  await getDb();
  app.listen(PORT, () => {
    console.log(`Servidor ativo em http://localhost:${PORT}`);
    console.log(`Painel ADM em http://localhost:${PORT}/admin`);
  });
}

start().catch((err) => {
  console.error('Erro ao iniciar o servidor:', err);
  process.exit(1);
});