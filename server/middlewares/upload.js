import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';

const uploadDir = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}-${safeName}`);
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
});

export async function handleFileUpload(file) {
  if (!file) return null;
  if (isCloudinaryConfigured) {
    const result = await cloudinary.uploader.upload(file.path, {
      folder: 'smartlms',
      resource_type: 'auto',
    });
    fs.unlink(file.path, () => {});
    return { url: result.secure_url, fileName: file.originalname, provider: 'cloudinary' };
  }
  return {
    url: `/uploads/${file.filename}`,
    fileName: file.originalname,
    provider: 'local',
  };
}
