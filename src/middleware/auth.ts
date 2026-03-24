import { Request, Response, NextFunction } from 'express';
import { validateToken } from '../utils/tokens';
import { logger } from '../utils/logger';
import '../types';

const BEARER_PREFIX = 'Bearer ';
const BEARER_PREFIX_LENGTH = BEARER_PREFIX.length;

export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith(BEARER_PREFIX)) {
    logger.warn('Missing or invalid authorization header', 'AUTH');
    res.status(401).json({ error: 'Missing or invalid authorization header' });
    return;
  }

  const token = authHeader.slice(BEARER_PREFIX_LENGTH).trim();

  if (!token) {
    logger.warn('Empty bearer token', 'AUTH');
    res.status(401).json({ error: 'Empty bearer token' });
    return;
  }

  const clientName = validateToken(token);

  if (!clientName) {
    logger.warn('Invalid token', 'AUTH');
    res.status(403).json({ error: 'Invalid token' });
    return;
  }

  req.clientName = clientName;
  next();
}
