import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface TokenPayload {
  id: number;
  username: string;
  role: string;
}

export interface AuthRequest extends Request {
  user?: TokenPayload;
}

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('Defina JWT_SECRET no .env com pelo menos 32 caracteres.');
  }
  return secret;
}

export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Acesso restrito. Faça login como administrador.' });
    return;
  }

  const token = header.slice(7).trim();
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as TokenPayload;
    if (decoded.role !== 'admin') {
      res.status(403).json({ error: 'Permissão insuficiente.' });
      return;
    }
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Sessão inválida ou expirada. Entre novamente.' });
  }
}