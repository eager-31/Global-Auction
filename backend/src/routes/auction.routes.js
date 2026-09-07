import { Router } from 'express';

import {
  createAuction,
  listAuctions,
  getAuction,
} from '../controllers/auction.controller.js';
import authMiddleware from '../middleware/auth.middleware.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { validate } from '../middleware/validate.js';
import { createAuctionSchema } from '../validators.js';

const router = Router();

router.post('/', authMiddleware, validate(createAuctionSchema), asyncHandler(createAuction));
router.get('/', asyncHandler(listAuctions));
router.get('/:id', asyncHandler(getAuction));

export default router;
