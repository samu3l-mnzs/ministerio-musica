import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { findUserByUsername } from '../models/userModel';
import { AuthRequest, getJwtSecret } from '../middlewares/authMiddleware';

export async function login(req: Request, res: Response): Promise<void> {
  const username = String(req.body?.username || '').trim();
  const password = String(req.body?.password || '');

  if (!username || !password) {
    res.status(400).json({ error: 'Informe usuário e senha.' });
    return;
  }

  const user = await findUserByUsername(username);
  if (!user) {
    res.status(401).json({ error: 'Usuário ou senha inválidos.' });
    return;
  }

  const validPassword = await bcrypt.compare(password, user.password_hash);
  if (!validPassword) {
    res.status(401).json({ error: 'Usuário ou senha inválidos.' });
    return;
  }

  const token = jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    getJwtSecret(),
    { expiresIn: '12h' }
  );

  res.json({
    token,
    user: { id: user.id, username: user.username, role: user.role }
  });
}

export function me(req: AuthRequest, res: Response): void {
  res.json({ user: req.user });
}