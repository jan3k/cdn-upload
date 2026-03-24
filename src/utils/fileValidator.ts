import { logger } from './logger';

export interface FileValidationOptions {
  allowedMimeTypes: string[];
  maxSize: number;
  file: {
    mimetype: string;
    size: number;
    originalname?: string;
  };
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
  details?: Record<string, unknown>;
}

export function validateFile(options: FileValidationOptions): ValidationResult {
  const { allowedMimeTypes, maxSize, file } = options;

  if (!file) {
    logger.warn('No file provided for validation', 'FILE_VALIDATOR');
    return {
      valid: false,
      error: 'No file provided',
    };
  }

  if (!allowedMimeTypes.includes(file.mimetype)) {
    logger.warn('Invalid MIME type', 'FILE_VALIDATOR', {
      received: file.mimetype,
      allowed: allowedMimeTypes,
    });
    return {
      valid: false,
      error: 'Unsupported file format',
      details: {
        message: `Allowed formats: ${allowedMimeTypes.join(', ')}`,
        received: file.mimetype,
      },
    };
  }

  if (file.size > maxSize) {
    logger.warn('File too large', 'FILE_VALIDATOR', {
      size: file.size,
      maxSize,
      sizeMB: (file.size / 1024 / 1024).toFixed(2),
      maxSizeMB: (maxSize / 1024 / 1024).toFixed(2),
    });
    return {
      valid: false,
      error: 'File too large',
      details: {
        message: `Maximum file size: ${maxSize} bytes (${(maxSize / 1024 / 1024).toFixed(2)} MB)`,
        received: `${file.size} bytes (${(file.size / 1024 / 1024).toFixed(2)} MB)`,
      },
    };
  }

  logger.log('File validation passed', 'FILE_VALIDATOR', {
    mimetype: file.mimetype,
    size: file.size,
  });

  return {
    valid: true,
  };
}
