import os from 'os';

export interface FormatDefaults {
  quality?: number;
  progressive?: boolean;
  mozjpeg?: boolean;
  effort?: number;
  compressionLevel?: number;
}

export interface ImageProcessingConfig {
  sharpConcurrency?: number;
  resize: {
    withoutEnlargement: boolean;
  };
  defaults: {
    avif: FormatDefaults;
    webp: FormatDefaults;
    png: FormatDefaults;
    jpeg: FormatDefaults;
  };
}

const cpuCount = os.cpus().length || 1;

export const imageProcessingConfig: ImageProcessingConfig = {
  sharpConcurrency: Math.max(1, Math.min(cpuCount, 4)),
  resize: {
    withoutEnlargement: false,
  },
  defaults: {
    avif: {
      quality: 70,
      effort: 3,
    },
    webp: {
      quality: 80,
    },
    png: {
      quality: 90,
      compressionLevel: 6,
      progressive: false,
    },
    jpeg: {
      quality: 90,
      progressive: true,
      mozjpeg: true,
    },
  },
};
