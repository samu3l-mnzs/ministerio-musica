import { getDb } from '../database';

export interface User {
  id: number;
  username: string;
  password_hash: string;
  role: string;
}

export async function findUserByUsername(username: string): Promise<User | undefined> {
  const db = await getDb();
  const { rows } = await db.query<User>(
    'SELECT id, username, password_hash, role FROM users WHERE username = $1',
    [username]
  );
  return rows[0];
}
