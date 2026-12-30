import { getDb } from '../database';

export interface User {
  id: number;
  username: string;
  password_hash: string;
  role: string;
}

export async function findUserByUsername(username: string): Promise<User | undefined> {
  const db = await getDb();
  return db.get<User>(
    'SELECT id, username, password_hash, role FROM users WHERE username = ?',
    [username]
  );
}