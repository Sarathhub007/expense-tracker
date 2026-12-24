import { Router } from 'express';
import { getProfile, updateProfile, uploadAvatarHandler } from '../controllers/userController.js';
import { authenticate } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { uploadAvatar } from '../middlewares/upload.js';
import { updateProfileSchema } from '../validators/schemas.js';

const router = Router();

router.use(authenticate);
router.get('/me', getProfile);
router.patch('/me', validate(updateProfileSchema), updateProfile);
router.post('/avatar', uploadAvatar, uploadAvatarHandler);

export default router;
