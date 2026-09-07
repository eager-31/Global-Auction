import { Router } from 'express';

import { createBid } from '../controllers/bid.controller.js';
import authMiddleware from '../middleware/auth.middleware.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { validate } from '../middleware/validate.js';
import { placeBidSchema } from '../validators.js';

const router = Router();

router.post('/', authMiddleware, validate(placeBidSchema), asyncHandler(createBid));

export default router;
