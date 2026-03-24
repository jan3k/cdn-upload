import express, { Request, Response, NextFunction } from 'express';
import { nanoid } from 'nanoid';
import { upload } from '../middleware/upload';
import { authMiddleware } from '../middleware/auth';
import { validateImageRequest, validateImageFile } from '../middleware/validation';
import { uploadAndProcessImage } from '../services/imageUploadService';
import { getClientUploadPath } from '../utils/tokens';
import { logger } from '../utils/logger';
import { env } from '../utils/env';
import { Variant } from '../types';

const router = express.Router();

function createMulterAsync(multerMiddleware: ReturnType<typeof upload.single>, fileType: string) {
  return (req: Request, res: Response): Promise<void> => {
    return new Promise((resolve, reject) => {
      multerMiddleware(req, res, (err) => {
        if (err) {
          logger.error(`Multer error (${fileType})`, 'UPLOAD', { error: err.message });
          reject(err);
        } else if (!req.file) {
          logger.warn(`No ${fileType} file in request`, 'UPLOAD');
          reject(new Error(`${fileType} file not found`));
        } else {
          resolve();
        }
      });
    });
  };
}

const multerImageAsync = createMulterAsync(upload.single('image'), 'image');

router.post(
  '/upload/image',
  authMiddleware,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await multerImageAsync(req, res);
      next();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'File upload error';
      logger.error('Upload failed', 'UPLOAD', { error: errorMessage });
      res.status(400).json({ error: errorMessage });
    }
  },
  validateImageRequest,
  validateImageFile,
  async (req: Request, res: Response) => {
    const requestId = nanoid(8);
    const validatedVariants = req.validatedVariants as Variant[];

    const uploadPath = getClientUploadPath(req.clientName!);
    if (!uploadPath) {
      logger.error('Upload path not configured for client', 'UPLOAD', {
        requestId,
        client: req.clientName,
      });
      res.status(500).json({ error: 'Upload path not configured' });
      return;
    }

    logger.log('Image upload request received', 'UPLOAD', {
      requestId,
      client: req.clientName,
      variantsCount: validatedVariants.length,
      tmpPath: req.file!.path,
    });

    const startTime = Date.now();

    try {
      const result = await uploadAndProcessImage(
        {
          tmpFilePath: req.file!.path,
          targetFolder: uploadPath,
          variants: validatedVariants,
          uploadDir: env.UPLOAD_DIR,
          basePath: env.BASE_PATH,
          baseUrl: env.BASE_URL,
        },
        req.file!.size,
        req.file!.mimetype,
      );

      const totalTime = Date.now() - startTime;

      logger.log('Image upload complete', 'UPLOAD', {
        requestId,
        client: req.clientName,
        variants: validatedVariants.length,
        processingTimeMs: totalTime,
      });

      res.json({
        success: true,
        clientName: req.clientName,
        originalFile: result.originalFile,
        processed: result.processed,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error('Image processing failed', 'UPLOAD', {
        requestId,
        error: errorMessage,
      });
      res.status(500).json({
        error: 'Image processing error',
        message: errorMessage,
      });
    }
  },
);

export default router;
