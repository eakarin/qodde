import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

const SECRET = new TextEncoder().encode(
  process.env.AUTH_SECRET || "qodde-dev-secret-change-me-in-production-please-32chars"
);
const COOKIE = "qodde_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export type SessionPayload = {
  userId: string;
  workspaceId: string;
};

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function createSession(payload: SessionPayload) {
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(SECRET);

  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: MAX_AGE,
    path: "/",
  });
}

export async function destroySession() {
  const store = await cookies();
  store.delete(COOKIE);
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

/** Returns the full authenticated context, or null. */
export async function getAuth() {
  const session = await getSession();
  if (!session) return null;

  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user) return null;

  // Ensure workspace belongs to user (multi-tenant isolation guard).
  const membership = await prisma.membership.findFirst({
    where: { userId: user.id, workspaceId: session.workspaceId },
    include: { workspace: true },
  });
  if (!membership) return null;

  return {
    user,
    workspace: membership.workspace,
    role: membership.role,
  };
}

export async function setActiveWorkspace(workspaceId: string) {
  const session = await getSession();
  if (!session) return false;
  const membership = await prisma.membership.findFirst({
    where: { userId: session.userId, workspaceId },
  });
  if (!membership) return false;
  await createSession({ userId: session.userId, workspaceId });
  return true;
}
