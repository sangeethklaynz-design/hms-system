import { z } from 'zod';

export const createBillingSchema = z.object({
  orderId: z
    .string()
    .min(1, 'Order ID is required')
    .optional(),
  subtotal: z
    .number()
    .min(0, 'Subtotal cannot be negative')
    .optional(),
  discountPercentage: z
    .number()
    .min(0, 'Discount cannot be negative')
    .max(100, 'Discount cannot exceed 100%')
    .optional(),
  discountAmount: z
    .number()
    .min(0, 'Discount amount cannot be negative')
    .optional(),
  taxPercentage: z
    .number()
    .min(0, 'Tax cannot be negative')
    .max(100, 'Tax cannot exceed 100%')
    .optional(),
  taxAmount: z
    .number()
    .min(0, 'Tax amount cannot be negative')
    .optional(),
  total: z
    .number()
    .min(0, 'Total cannot be negative')
    .optional(),
  paymentMethod: z
    .enum(['cash', 'card', 'mobile', 'online', 'check'], {
      errorMap: () => ({ message: 'Invalid payment method' }),
    }),
  paymentStatus: z
    .enum(['pending', 'completed', 'failed'], {
      errorMap: () => ({ message: 'Invalid payment status' }),
    })
    .optional(),
  notes: z
    .string()
    .max(500, 'Notes cannot exceed 500 characters')
    .optional(),
});

export type BillingInput = z.infer<typeof createBillingSchema>;
