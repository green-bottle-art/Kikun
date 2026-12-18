import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { put } from '@vercel/blob';

const LOCAL_UPLOAD_PREFIX = 'uploads/';

export function getAttachmentMimeType(filename: string): string {
  const extension = path.extname(filename).toLowerCase();
  return {
    '.pdf': 'application/pdf',
    '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.jpg': 'image/jpeg',
    '.png': 'image/png',
  }[extension] || 'application/octet-stream';
}

export async function uploadAttachment(file: File): Promise<{ storageKey: string }> {
  const extension = path.extname(file.name).toLowerCase();
  const filename = `${randomUUID()}${extension}`;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`uploads/${filename}`, await file.arrayBuffer(), {
      access: 'public',
      addRandomSuffix: false,
    });
    return { storageKey: `blob:${blob.url}` };
  }

  const uploadDirectory = path.join(process.cwd(), 'storage', 'uploads');
  await mkdir(uploadDirectory, { recursive: true });
  const filePath = path.join(uploadDirectory, filename);
  await writeFile(filePath, Buffer.from(await file.arrayBuffer()), { flag: 'wx' });
  return { storageKey: `${LOCAL_UPLOAD_PREFIX}${filename}` };
}

export async function readAttachment(storageKey: string): Promise<Buffer | null> {
  if (storageKey.startsWith('blob:')) {
    const response = await fetch(storageKey.slice(5));
    if (!response.ok) return null;
    return Buffer.from(await response.arrayBuffer());
  }

  const filenameMatch = storageKey.match(/^uploads\/([0-9a-f-]{36}\.(?:pdf|pptx|docx|jpg|png))$/i);
  if (!filenameMatch) return null;
  try {
    return await readFile(path.join(process.cwd(), 'storage', 'uploads', filenameMatch[1]));
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') {
      return null;
    }
    throw error;
  }
}

export async function deleteAttachment(storageKey: string): Promise<void> {
  if (storageKey.startsWith('blob:')) {
    const { del } = await import('@vercel/blob');
    await del(storageKey.slice(5));
    return;
  }
  const filenameMatch = storageKey.match(/^uploads\/([0-9a-f-]{36}\.(?:pdf|pptx|docx|jpg|png))$/i);
  if (filenameMatch) {
    await unlink(path.join(process.cwd(), 'storage', 'uploads', filenameMatch[1]));
  }
}
