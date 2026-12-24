import { prisma } from '../config/prisma.js';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import { ApiError } from '../middlewares/errorHandler.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sanitizeUser } from '../services/authService.js';

export const getProfile = asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    include: { subscription: true },
  });
  res.json({
    success: true,
    data: { ...sanitizeUser(user), subscription: user.subscription },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const updated = await prisma.user.update({
    where: { id: req.user.id },
    data: req.body,
  });
  res.json({
    success: true,
    message: 'Profile updated successfully',
    data: sanitizeUser(updated),
  });
});

export const uploadAvatarHandler = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please select an image file to upload');
  }

  let avatarUrl = '';
  let storage = 'cloudinary';

  if (isCloudinaryConfigured) {
    const uploadResult = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'ledgerflow/avatars',
          transformation: [{ width: 320, height: 320, crop: 'fill', gravity: 'face' }],
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      stream.end(req.file.buffer);
    });
    avatarUrl = uploadResult.secure_url;
  } else {
    // Graceful dev fallback when Cloudinary keys aren't configured
    storage = 'local-base64';
    avatarUrl = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
  }

  const updated = await prisma.user.update({
    where: { id: req.user.id },
    data: { avatarUrl },
  });

  res.json({
    success: true,
    message:
      storage === 'cloudinary'
        ? 'Avatar uploaded to Cloudinary'
        : 'Avatar saved locally (configure Cloudinary keys in .env for cloud hosting)',
    data: { user: sanitizeUser(updated), storage },
  });
});
