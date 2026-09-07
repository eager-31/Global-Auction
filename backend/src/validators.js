import { z } from 'zod';

// Request-body schemas. Zod strips unknown keys, so these also whitelist input.

export const registerSchema = z.object({
  username: z.string().trim().min(2, 'username must be at least 2 characters').max(40),
  email: z.string().trim().email('a valid email is required').max(200),
  password: z.string().min(6, 'password must be at least 6 characters').max(200),
});

export const loginSchema = z.object({
  email: z.string().trim().email('a valid email is required').max(200),
  password: z.string().min(1, 'password is required').max(200),
});

export const createAuctionSchema = z.object({
  title: z.string().trim().min(1, 'title is required').max(140),
  description: z.string().trim().max(4000).optional().default(''),
  startPrice: z.coerce.number().finite('startPrice must be a number').min(0, 'startPrice cannot be negative'),
  endTime: z.coerce
    .date({ invalid_type_error: 'endTime must be a valid date' })
    .refine((d) => d.getTime() > Date.now(), 'endTime must be in the future'),
  // imageData content is checked in imageStore.js; here we only cap size.
  imageData: z.string().max(8_000_000).optional(),
  imageUrl: z.string().url('imageUrl must be a valid URL').max(500).optional().or(z.literal('')),
});

export const placeBidSchema = z.object({
  auctionId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'a valid auctionId is required'),
  amount: z.coerce.number().finite('amount must be a number').positive('amount must be greater than 0'),
});
