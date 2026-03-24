import path from 'path';

export function getUserFullPath(uploadDir: string, clientName: string): string {
  return path.resolve(uploadDir, clientName);
}

export function getDatePath(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}/${month}`;
}

function applyBaseUrl(urlPath: string, baseUrl: string): string {
  if (baseUrl && baseUrl.trim() !== '') {
    return `${baseUrl.replace(/\/+$/, '')}${urlPath}`;
  }
  return urlPath;
}

export function fsPathToPublicUrl(
  fsPath: string,
  uploadDir: string,
  basePath: string,
  baseUrl: string,
): string {
  const relativePath = path.relative(uploadDir, fsPath);
  const urlPath = `${basePath}/${relativePath}`.replace(/\\/g, '/');
  return applyBaseUrl(urlPath, baseUrl);
}

export function dirToPublicBasePath(
  dirPath: string,
  uploadDir: string,
  basePath: string,
  baseUrl: string,
): string {
  const relativePath = path.relative(uploadDir, dirPath);
  const normalizedBasePath = basePath.replace(/\/+$/, '');
  const relativeSuffix = relativePath ? `/${relativePath}` : '';
  const urlPath = `${normalizedBasePath}${relativeSuffix}`.replace(/\\/g, '/');
  return applyBaseUrl(urlPath, baseUrl);
}
