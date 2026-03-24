import express, { Request, Response, ErrorRequestHandler } from 'express';
import fs from 'fs/promises';
import path from 'path';
import uploadRoutes from './routes/upload';
import { loadTokens } from './utils/tokens';
import { logger } from './utils/logger';
import { env } from './utils/env';

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/api', uploadRoutes);

async function checkStorageWritable(): Promise<void> {
  const name = `.healthcheck_${process.pid}_${Date.now()}`;
  const testFile = path.join(env.UPLOAD_DIR, name);
  await fs.writeFile(testFile, 'ok', { flag: 'w' });
  await fs.rm(testFile, { force: true });
}

app.get('/health', async (_req: Request, res: Response) => {
  try {
    await checkStorageWritable();
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    logger.error('Health check failed', 'HEALTH', { error: errorMessage });
    res.status(503).json({ status: 'error', timestamp: new Date().toISOString() });
  }
});

app.get('/health/ready', async (_req: Request, res: Response) => {
  try {
    await checkStorageWritable();
    res.json({ status: 'ready', timestamp: new Date().toISOString() });
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    logger.error('Readiness check failed', 'HEALTH', {
      error: errorMessage,
      uploadDir: env.UPLOAD_DIR,
    });
    res.status(503).json({ status: 'not_ready', timestamp: new Date().toISOString() });
  }
});

app.get('/health/live', async (_req: Request, res: Response) => {
  try {
    await checkStorageWritable();
    res.json({
      status: 'ok',
      writable: true,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      pid: process.pid,
    });
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    logger.error('Liveness check failed', 'HEALTH', { error: errorMessage });
    res.status(503).json({
      status: 'error',
      writable: false,
      error: errorMessage,
      timestamp: new Date().toISOString(),
    });
  }
});

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  void _next;

  let errorMessage = 'Unknown error';
  let errorStack: string | undefined;

  if (err instanceof Error) {
    errorMessage = err.message;
    errorStack = err.stack;
  } else if (typeof err === 'string') {
    errorMessage = err;
  }

  logger.error('Unhandled error', 'SERVER', {
    error: errorMessage,
    stack: errorStack,
  });
  res.status(500).json({
    error: 'Internal Server Error',
    message: errorMessage,
  });
};

app.use(errorHandler);

async function bootstrap(): Promise<void> {
  await fs.mkdir(env.UPLOAD_DIR, { recursive: true });
  await loadTokens();

  app.listen(env.PORT, () => {
    logger.log('Server started', 'SERVER', {
      config: {
        port: env.PORT,
        nodeEnv: env.NODE_ENV,
        uploadDir: env.UPLOAD_DIR,
        basePath: env.BASE_PATH,
        baseUrl: env.BASE_URL,
        maxFileSizeMB: (env.MAX_FILE_SIZE / 1024 / 1024).toFixed(2),
      },
    });
  });
}

bootstrap().catch((err: unknown) => {
  const error = err instanceof Error ? err : new Error('Unknown bootstrap error');
  logger.error('Server bootstrap failed', 'SERVER', {
    error: error.message,
    stack: error.stack,
  });
  process.exit(1);
});
