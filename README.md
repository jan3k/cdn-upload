# CDN Image Upload Service

HTTP service for authenticated image uploads with automatic variant generation and filesystem-to-public-URL mapping.

## Features
- Bearer token authentication (`Authorization: Bearer <token>`)
- Supported input formats: JPEG, PNG, WebP, AVIF
- Variant generation with custom width, optional height, output format, and encoder options
- Public URL generation from local filesystem paths
- Health checks (`/health`, `/health/ready`, `/health/live`)

## API

Base path: `/api`

### POST /upload/image
Uploads a single image, generates variants, and returns public URLs.

Form-data:
- `image` (file) — required, JPEG/PNG/WebP/AVIF, size <= `MAX_FILE_SIZE`
- `variants` (JSON or stringified JSON) — array of:
  - `key` (string)
  - `width` (number, required)
  - `height` (number, optional)
  - `format` (`jpg`/`jpeg`/`png`/`webp`/`avif`, optional)
  - `options` (object, optional; for example `{ "quality": 90, "progressive": true }`)

Headers:
- `Authorization: Bearer <token>`

Response:
```json
{
  "success": true,
  "clientName": "demo-client",
  "originalFile": {
    "filename": "original_xxx.jpg",
    "path": "https://cdn.example.com/uploads/demo-client/2025/12/original_xxx.jpg",
    "size": 1234,
    "mimetype": "image/jpeg"
  },
  "processed": [
    {
      "key": "avif_lg",
      "width": 2000,
      "format": "avif",
      "options": { "quality": 70 },
      "url": "https://cdn.example.com/uploads/demo-client/2025/12/avif_lg_xxx.avif"
    }
  ]
}
```

### Health checks
- `GET /health` - basic liveness
- `GET /health/ready` - readiness with write test
- `GET /health/live` - extended liveness info

## Configuration

Environment variables (`.env`):
```env
PORT=3000
NODE_ENV=development
UPLOAD_DIR=/var/www/cdn/uploads
BASE_PATH=/uploads
BASE_URL=https://cdn.example.com
MAX_FILE_SIZE=10485760
CLIENT_TOKENS=[{"clientName":"demo-client","token":"replace-with-demo-token","uploadPath":"uploads/demo-client"}]
```

Notes:
- `CLIENT_TOKENS` must be a JSON array.
- `uploadPath` must be relative to `UPLOAD_DIR`.
- `BASE_PATH` and `BASE_URL` are used to convert filesystem paths to public URLs.

## Usage

### Start (development)
```bash
npm install
npm run dev
```

### Start (production)
```bash
npm install
npm run build
npm start
```

### Example upload
```bash
curl -X POST http://localhost:3000/api/upload/image \
  -H "Authorization: Bearer replace-with-demo-token" \
  -F "image=@/path/to/image.jpg" \
  -F 'variants=[{"key":"avif_lg","width":2000,"format":"avif","options":{"quality":70}},{"key":"jpg_md","width":1400,"format":"jpg","options":{"quality":90,"progressive":true}}]'
```

## Architecture
- `src/server.ts` - Express bootstrap, health endpoints, route mount
- `src/routes/upload.ts` - upload endpoint
- `src/middleware/auth.ts` - bearer token auth
- `src/middleware/upload.ts` - Multer disk storage in the system temp directory
- `src/middleware/validation.ts` - request and file validation
- `src/services/imageUploadService.ts` - final storage path, Sharp processing, public URL mapping
- `src/utils/*` - env, tokens, logging, tmp file handling, path resolution, file validation

Data layout:
- Images are stored under `${UPLOAD_DIR}/{uploadPath}/{YYYY}/{MM}/...`

## Development
- `npm run build` - compile TypeScript
- `npm run dev` - watch mode
- `npm run lint` - ESLint + Prettier
- `npm run typecheck` - TypeScript `--noEmit`
