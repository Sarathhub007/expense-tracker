import multer from 'multer';
import { ApiError } from './errorHandler.js';

const storage = multer.memoryStorage();

export const uploadAvatar = multer({
  storage,
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.mimetype)) {
      return cb(new ApiError(400, 'Only JPEG, PNG, WEBP, or GIF images are allowed'));
    }
    cb(null, true);
  },
}).single('avatar');
