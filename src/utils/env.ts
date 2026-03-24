import { cleanEnv, str, num } from 'envalid';
import dotenv from 'dotenv';

dotenv.config({ quiet: true });

export const env = cleanEnv(process.env, {
  PORT: num({ default: 3000, desc: 'Server port' }),
  NODE_ENV: str({
    choices: ['development', 'production', 'test'],
    default: 'development',
    desc: 'Node environment',
  }),

  UPLOAD_DIR: str({
    default: './uploads',
    desc: 'Directory for uploaded files',
  }),
  BASE_PATH: str({
    default: '/uploads',
    desc: 'Base path for file URLs',
  }),
  BASE_URL: str({
    default: '',
    desc: 'Base URL for public file access (e.g., https://cdn.example.com)',
    example: 'https://cdn.example.com',
  }),

  MAX_FILE_SIZE: num({
    default: 10485760,
    desc: 'Maximum file size in bytes',
  }),

  CLIENT_TOKENS: str({
    default: '',
    desc: 'Client authentication tokens as JSON array',
    example:
      '[{"clientName":"example-client","token":"abc123","uploadPath":"uploads/example-client"}]',
  }),
});
