import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure upload directories exist (supports optional UPLOAD_DIR for Render Persistent Disk)
export const uploadBaseDir = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.resolve(__dirname, '../../uploads');
const activitiesUploadDir = path.join(uploadBaseDir, 'activities');
const reportsUploadDir = path.join(uploadBaseDir, 'reports');

[uploadBaseDir, activitiesUploadDir, reportsUploadDir].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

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

// Storage for Activities
const activityStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, activitiesUploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `act-evidence-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, safeName);
  },
});

// Storage for Reports
const reportStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, reportsUploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `rep-evidence-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, safeName);
  },
});

const limits = {
  fileSize: 5 * 1024 * 1024, // 5 MB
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
 * Express error-handling wrapper for multer upload middleware
 */
export function handleUpload(multerUploadMiddleware) {
  return (req, res, next) => {
    multerUploadMiddleware(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            success: false,
            error: 'File size exceeds maximum 5MB limit.',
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
