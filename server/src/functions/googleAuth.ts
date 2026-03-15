import type { APIGatewayProxyHandler } from 'aws-lambda';
import { OAuth2Client } from 'google-auth-library';
import { eq } from 'drizzle-orm';
import { loadSecrets } from '../utils/secretsManager';
import { getDb } from '../db';
import { users } from '../db/schema';
import { signToken } from '../utils/jwt';
import { ok, err } from '../utils/response';

export const handler: APIGatewayProxyHandler = async (event) => {
  await loadSecrets();

  const { credential } = JSON.parse(event.body || '{}') as { credential?: string };
  if (!credential) return err('credential is required');

  const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID!;
  const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: GOOGLE_CLIENT_ID });
    payload = ticket.getPayload()!;
  } catch {
    return err('Invalid Google credential', 401);
  }

  const { sub: googleId, email, name, picture: avatar, email_verified } = payload;
  if (!email) return err('Email not available from Google account', 400);

  const db = getDb();

  let user = await db.query.users.findFirst({ where: eq(users.email, email) });

  if (user) {
    if (!user.googleId) {
      await db.update(users)
        .set({ googleId, emailVerified: new Date() })
        .where(eq(users.id, user.id));
      user = { ...user, googleId };
    }
  } else {
    [user] = await db.insert(users).values({
      googleId,
      email,
      name: name || email.split('@')[0],
      avatar,
      emailVerified: email_verified ? new Date() : null,
      password: null,
    }).returning();
  }

  const token = signToken(user);

  return ok({
    user: { id: user.id, email: user.email, name: user.name, avatar: user.avatar, role: user.role },
    token,
  });
};
