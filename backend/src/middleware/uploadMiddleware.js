import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { put } from '@vercel/blob';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const useBlobStorage = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const isVercelRuntime = Boolean(process.env.VERCEL);

// Local disk directory (used in local dev when BLOB_READ_WRITE_TOKEN is not configured)
export const uploadBaseDir = isVercelRuntime
  ? path.join('/tmp', 'ecotrack-uploads')
  : path.resolve(__dirname, '../../uploads');

const activitiesUploadDir = path.join(uploadBaseDir, 'activities');
const reportsUploadDir = path.join(uploadBaseDir, 'reports');

if (!useBlobStorage && !isVercelRuntime) {
  [uploadBaseDir, activitiesUploadDir, reportsUploadDir].forEach((dir) => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
}

const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp'];

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!allowedExtensions.includes(ext) || !allowedMimeTypes.includes(file.mimetype)) {
    const error = new Error('Unsupported image format. Allowed formats: JPG, JPEG, PNG, WebP.');
    error.code = 'INVALID_FILE_TYPE';
    return cb(error, false);
  }
  cb(null, true);
};

function createDiskStorage(targetDir, prefix) {
  return multer.diskStorage({
    destination: (req, file, cb) => {
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }
      cb(null, targetDir);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const safeName = `${prefix}-evidence-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
      cb(null, safeName);
    },
  });
}

// Use memoryStorage for cloud uploads (Vercel Blob) and diskStorage for local development
const activityStorage = (useBlobStorage || isVercelRuntime)
  ? multer.memoryStorage()
  : createDiskStorage(activitiesUploadDir, 'act');

const reportStorage = (useBlobStorage || isVercelRuntime)
  ? multer.memoryStorage()
  : createDiskStorage(reportsUploadDir, 'rep');

// Keep within Vercel's 4.5 MB serverless request limit when deployed on Vercel
const limits = {
  fileSize: isVercelRuntime ? 4 * 1024 * 1024 : 5 * 1024 * 1024,
};

export const uploadActivityPhoto = multer({
  storage: activityStorage,
  limits,
  fileFilter,
}).single('photo');

export const uploadReportPhoto = multer({
  storage: reportStorage,
  limits,
  fileFilter,
}).single('photo');

/**
 * Persist an uploaded evidence image to Vercel Blob (when configured) or return the local /uploads path.
 * Refuses ephemeral /tmp persistence on Vercel if persistent cloud storage is not configured.
 */
export async function persistUploadedFile(file, folder) {
  if (!file) return null;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
    const prefix = folder === 'reports' ? 'rep' : 'act';
    const blobPath = `ecotrack/${folder}/${prefix}-evidence-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    const blob = await put(blobPath, file.buffer, {
      access: 'public',
      contentType: file.mimetype || 'image/jpeg',
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    return blob.url;
  }

  if (process.env.VERCEL) {
    const err = new Error('Persistent cloud image storage (BLOB_READ_WRITE_TOKEN) is not configured on Vercel.');
    err.statusCode = 503;
    throw err;
  }

  return `/uploads/${folder}/${file.filename}`;
}

/**
 * Express error-handling wrapper for multer upload middleware
 */
export function handleUpload(multerUploadMiddleware) {
  return (req, res, next) => {
    multerUploadMiddleware(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            success: false,
            error: isVercelRuntime
              ? 'File size exceeds maximum 4MB upload limit.'
              : 'File size exceeds maximum 5MB limit.',
          });
        }
        return res.status(400).json({
          success: false,
          error: `Upload error: ${err.message}`,
        });
      } else if (err) {
        return res.status(400).json({
          success: false,
          error: err.message || 'Error processing uploaded file.',
        });
      }
      next();
    });
  };
}
