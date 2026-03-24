import { logger } from './logger';
import path from 'path';

export interface ClientConfig {
  token: string;
  uploadPath: string;
}

type TokenMap = Record<string, ClientConfig>;

let tokenMap: TokenMap = {};

function isValidUploadPath(uploadPath: string): boolean {
  if (!uploadPath) return false;
  if (path.isAbsolute(uploadPath)) return false;
  if (uploadPath.includes('..')) return false;
  return true;
}

export async function loadTokens(): Promise<void> {
  try {
    const tokensEnv = process.env.CLIENT_TOKENS;

    if (!tokensEnv) {
      logger.error('CLIENT_TOKENS environment variable not set', 'TOKENS');
      tokenMap = {};
      return;
    }

    const tokensArray = JSON.parse(tokensEnv) as Array<{
      clientName: string;
      token: string;
      uploadPath: string;
    }>;

    if (!Array.isArray(tokensArray)) {
      logger.error('CLIENT_TOKENS must be a JSON array', 'TOKENS');
      tokenMap = {};
      return;
    }

    tokenMap = {};
    let validCount = 0;
    let invalidCount = 0;

    for (const entry of tokensArray) {
      const { clientName, token, uploadPath } = entry;

      if (!clientName || !token || !uploadPath) {
        logger.warn('Skipping token entry: missing clientName, token, or uploadPath', 'TOKENS', {
          entry,
        });
        invalidCount++;
        continue;
      }

      if (!isValidUploadPath(uploadPath)) {
        logger.warn(
          'Skipping token entry: invalid uploadPath (absolute or contains ..)',
          'TOKENS',
          {
            clientName,
            uploadPath,
          },
        );
        invalidCount++;
        continue;
      }

      tokenMap[clientName.trim()] = {
        token: token.trim(),
        uploadPath: uploadPath.trim(),
      };
      validCount++;
    }

    logger.log('Tokens loaded from environment', 'TOKENS', {
      valid: validCount,
      invalid: invalidCount,
      total: validCount + invalidCount,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error('Failed to load tokens (invalid JSON?)', 'TOKENS', { error: errorMessage });
    tokenMap = {};
  }
}

export function validateToken(token: string): string | null {
  for (const [clientName, config] of Object.entries(tokenMap)) {
    if (config.token === token) {
      return clientName;
    }
  }
  return null;
}

export function getClientUploadPath(clientName: string): string | null {
  const config = tokenMap[clientName];
  return config?.uploadPath ?? null;
}
