import multer from 'multer';
import os from 'os';
import path from 'path';
import { nanoid } from 'nanoid';
import { env } from '../utils/env';

const imageStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, os.tmpdir());
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.tmp';
    cb(null, `upload_${Date.now()}_${nanoid(12)}${ext}`);
  },
});

export const upload = multer({
  storage: imageStorage,
  limits: { fileSize: env.MAX_FILE_SIZE },
});
