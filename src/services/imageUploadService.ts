import fs from 'fs/promises';
import path from 'path';
import sharp from 'sharp';
import { nanoid } from 'nanoid';
import { logger } from '../utils/logger';
import { getDatePath, fsPathToPublicUrl } from '../utils/pathResolver';
import { removeTmpFile } from '../utils/tmpFileHandler';
import { Variant } from '../types';
import { imageProcessingConfig } from '../config/imageProcessing';

if (typeof imageProcessingConfig.sharpConcurrency === 'number') {
  const value = Math.max(1, Math.floor(imageProcessingConfig.sharpConcurrency));
  sharp.concurrency(value);
}

export interface ProcessedImage extends Variant {
  url: string;
}

export interface UploadImageOptions {
  tmpFilePath: string;
  targetFolder: string;
  variants: Variant[];
  uploadDir: string;
  basePath: string;
  baseUrl: string;
}

export interface UploadImageResult {
  originalFile: {
    filename: string;
    path: string;
    size: number;
    mimetype: string;
  };
  processed: ProcessedImage[];
}

export async function uploadAndProcessImage(
  options: UploadImageOptions,
  fileSize: number,
  fileMimetype: string,
): Promise<UploadImageResult> {
  const { tmpFilePath, targetFolder, variants, uploadDir, basePath, baseUrl } = options;

  const datePath = getDatePath();
  const uploadPath = path.join(uploadDir, targetFolder, datePath);

  await fs.mkdir(uploadPath, { recursive: true });

  const id = nanoid(12);
  const ext = path.extname(tmpFilePath).toLowerCase().replace('.', '');
  const originalFilename = `original_${id}.${ext}`;
  const originalPath = path.join(uploadPath, originalFilename);

  await fs.copyFile(tmpFilePath, originalPath);
  await removeTmpFile(tmpFilePath);

  logger.log('Image moved from tmp to final location', 'IMAGE_UPLOAD', {
    from: tmpFilePath,
    to: originalPath,
    targetFolder,
  });

  const processedResults: ProcessedImage[] = [];

  for (const variant of variants) {
    try {
      const variantPath = await createVariant(originalPath, variant, uploadPath);
      const publicUrl = fsPathToPublicUrl(variantPath, uploadDir, basePath, baseUrl);

      processedResults.push({
        ...variant,
        url: publicUrl,
      });

      logger.log('Variant processed', 'IMAGE_UPLOAD', {
        variant: variant.key,
        path: variantPath,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error('Variant processing failed', 'IMAGE_UPLOAD', {
        variant: variant.key,
        error: errorMessage,
      });

      await fs.unlink(originalPath).catch(() => {});
      throw new Error(`Failed to process variant "${variant.key}": ${errorMessage}`);
    }
  }

  const publicOriginalPath = fsPathToPublicUrl(originalPath, uploadDir, basePath, baseUrl);

  return {
    originalFile: {
      filename: originalFilename,
      path: publicOriginalPath,
      size: fileSize,
      mimetype: fileMimetype,
    },
    processed: processedResults,
  };
}

async function createVariant(
  sourcePath: string,
  variant: Variant,
  outputDir: string,
): Promise<string> {
  const id = nanoid(12);
  let format = variant.format || 'jpg';
  if (format.toLowerCase() === 'jpeg') {
    format = 'jpg';
  }

  const filename = `${variant.key}_${id}.${format}`;
  const outputPath = path.join(outputDir, filename);

  const resizeOptions =
    typeof variant.height === 'number'
      ? { width: variant.width, height: variant.height }
      : { width: variant.width };

  const resizeConfig = {
    ...resizeOptions,
    withoutEnlargement: imageProcessingConfig.resize.withoutEnlargement,
  };

  let pipeline = sharp(sourcePath).resize(resizeConfig);
  const options = variant.options || {};
  const defaults = imageProcessingConfig.defaults;

  switch (format.toLowerCase()) {
    case 'avif':
      pipeline = pipeline.avif({
        quality: (options.quality as number) || defaults.avif.quality || 70,
        effort: (options.effort as number) || defaults.avif.effort || 4,
      });
      break;
    case 'webp':
      pipeline = pipeline.webp({
        quality: (options.quality as number) || defaults.webp.quality || 80,
      });
      break;
    case 'png':
      pipeline = pipeline.png({
        quality: (options.quality as number) || defaults.png.quality || 90,
        progressive: (options.progressive as boolean) ?? defaults.png.progressive ?? false,
        compressionLevel:
          (options.compressionLevel as number) ?? defaults.png.compressionLevel ?? undefined,
      });
      break;
    case 'jpg':
    default:
      pipeline = pipeline.jpeg({
        quality: (options.quality as number) || defaults.jpeg.quality || 90,
        progressive: (options.progressive as boolean) ?? defaults.jpeg.progressive ?? true,
        mozjpeg: (options.mozjpeg as boolean) ?? defaults.jpeg.mozjpeg ?? true,
      });
      break;
  }

  await pipeline.toFile(outputPath);
  return outputPath;
}
