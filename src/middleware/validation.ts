import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { logger } from '../utils/logger';
import { env } from '../utils/env';
import { validateFile } from '../utils/fileValidator';
import { variantSchema } from '../types';
import '../types';

const ALLOWED_IMAGE_FORMATS = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

const bodySchema = z.object({
  variants: z.array(variantSchema),
});

export async function validateImageRequest(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  let variants: unknown;
  try {
    const rawVariants = req.body?.variants;
    variants = typeof rawVariants === 'string' ? JSON.parse(rawVariants) : rawVariants;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error('Invalid JSON in variants', 'VALIDATION', { error: errorMessage });
    res.status(400).json({ error: 'Invalid JSON in variants' });
    return;
  }

  const parseResult = bodySchema.safeParse({ variants });
  if (!parseResult.success) {
    logger.error('Variants validation failed', 'VALIDATION', {
      errors: parseResult.error.issues,
    });
    res.status(400).json({
      error: 'Invalid variants data',
      details: parseResult.error.issues,
    });
    return;
  }

  req.validatedVariants = parseResult.data.variants;
  next();
}

export async function validateImageFile(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  if (!req.file) {
    logger.warn('No file provided', 'VALIDATION');
    res.status(400).json({ error: 'No image file provided as "image"' });
    return;
  }

  const validationResult = validateFile({
    allowedMimeTypes: ALLOWED_IMAGE_FORMATS,
    maxSize: env.MAX_FILE_SIZE,
    file: req.file,
  });

  if (!validationResult.valid) {
    res.status(400).json({
      error: validationResult.error,
      ...validationResult.details,
    });
    return;
  }

  next();
}
