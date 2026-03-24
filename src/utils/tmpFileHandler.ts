import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import { nanoid } from 'nanoid';
import { logger } from './logger';

export async function saveToTmp(
  fileBuffer: Buffer | NodeJS.ArrayBufferView,
  originalFilename: string,
): Promise<string> {
  const tmpDir = os.tmpdir();
  const ext = path.extname(originalFilename) || '.tmp';
  const uniqueId = nanoid(12);
  const timestamp = Date.now();
  const filename = `upload_${timestamp}_${uniqueId}${ext}`;
  const tmpPath = path.join(tmpDir, filename);

  await fs.writeFile(tmpPath, fileBuffer);

  logger.log('File saved to tmp', 'TMP_HANDLER', {
    path: tmpPath,
    originalFilename,
  });

  return tmpPath;
}

export async function removeTmpFile(filePath: string): Promise<void> {
  try {
    await fs.unlink(filePath);
    logger.log('Tmp file removed', 'TMP_HANDLER', { path: filePath });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.warn('Failed to remove tmp file', 'TMP_HANDLER', {
      path: filePath,
      error: errorMessage,
    });
  }
}
