import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { UserRole } from '../models';

export interface AuthTokenPayload {
  userId: string;
  role: UserRole;
}

const JWT_ALGORITHM = 'HS256' as const;

export function signAccessToken(payload: AuthTokenPayload): string {
  const options: SignOptions = {
    algorithm: JWT_ALGORITHM,
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, env.jwtSecret, options);
}

export function verifyAccessToken(token: string): AuthTokenPayload {
  const decoded = jwt.verify(token, env.jwtSecret, {
    algorithms: [JWT_ALGORITHM],
  });
  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    typeof decoded.userId !== 'string' ||
    (decoded.role !== 'admin' && decoded.role !== 'employee')
  ) {
    throw new Error('Invalid token payload');
  }
  return { userId: decoded.userId, role: decoded.role };
}
