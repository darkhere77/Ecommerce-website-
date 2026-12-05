import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { users } from './schema.ts';

const INITIAL_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'narenvenkaat@gmail.com').trim().toLowerCase();

function computeInitials(name: string, email: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  if (parts.length === 1 && parts[0].length >= 2) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (email.slice(0, 2) || 'LU').toUpperCase();
}

export async function getOrCreateUser(uid: string, email: string, displayName?: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const safeName = (displayName || normalizedEmail.split('@')[0] || 'LUMEN Member').trim();
  const isInitialAdmin = normalizedEmail === INITIAL_ADMIN_EMAIL;

  try {
    const existingByUid = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (existingByUid.length > 0) {
      const current = existingByUid[0];
      if (current.email !== normalizedEmail || (isInitialAdmin && current.role !== 'admin')) {
        const updated = await db
          .update(users)
          .set({
            email: normalizedEmail,
            role: isInitialAdmin ? 'admin' : current.role,
            updatedAt: new Date(),
          })
          .where(eq(users.uid, uid))
          .returning();
        return updated[0];
      }
      return current;
    }

    const result = await db
      .insert(users)
      .values({
        uid,
        name: safeName,
        email: normalizedEmail,
        phone: '',
        role: isInitialAdmin ? 'admin' : 'customer',
        isBlocked: false,
        avatarInitials: computeInitials(safeName, normalizedEmail),
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: normalizedEmail,
          updatedAt: new Date(),
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('Database user synchronization failed. Please try again.', { cause: error });
  }
}

export async function getAllUsersFromDb() {
  try {
    return await db.select().from(users);
  } catch (error) {
    console.error('Database query failed in getAllUsersFromDb:', error);
    throw new Error('Failed to retrieve user records.', { cause: error });
  }
}

export async function updateUserProfileInDb(uid: string, name: string, phone: string) {
  try {
    const updated = await db
      .update(users)
      .set({
        name,
        phone,
        avatarInitials: computeInitials(name, ''),
        updatedAt: new Date(),
      })
      .where(eq(users.uid, uid))
      .returning();
    return updated[0] ?? null;
  } catch (error) {
    console.error('Database query failed in updateUserProfileInDb:', error);
    throw new Error('Failed to update user profile.', { cause: error });
  }
}
