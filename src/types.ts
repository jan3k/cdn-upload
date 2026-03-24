/**
 * Global type declarations for the CDN upload service
 */

import { z } from 'zod';

// Variant schema and type for image processing
const ALLOWED_VARIANT_FORMATS = ['jpg', 'jpeg', 'png', 'webp', 'avif'] as const;

export const variantSchema = z.object({
  key: z.string(),
  width: z.number().int().positive(),
  height: z.number().int().positive().optional(),
  format: z
    .string()
    .trim()
    .toLowerCase()
    .optional()
    .refine(
      (val) =>
        !val || ALLOWED_VARIANT_FORMATS.includes(val as (typeof ALLOWED_VARIANT_FORMATS)[number]),
      { message: `format must be one of: ${ALLOWED_VARIANT_FORMATS.join(', ')}` },
    ),
  options: z.record(z.string(), z.unknown()).optional(),
});

export type Variant = z.infer<typeof variantSchema>;

// Extend Express Request interface with custom properties
declare global {
  namespace Express {
    interface Request {
      clientName?: string;
      validatedVariants?: Variant[];
    }
  }
}
