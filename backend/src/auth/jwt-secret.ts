// A hardcoded fallback secret here would mean every JWT in every
// deployment that forgets to set JWT_SECRET is signed with a value
// sitting in this repo's history - fail fast instead.
export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error(
      'JWT_SECRET environment variable is not set. Refusing to start with a hardcoded fallback secret.',
    );
  }
  return secret;
}
