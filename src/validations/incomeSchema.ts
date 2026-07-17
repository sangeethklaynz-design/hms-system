import { z } from 'zod';

export const createIncomeSchema = z.object({
  description: z
    .string()
    .min(5, 'Description must be at least 5 characters')
    .max(200, 'Description cannot exceed 200 characters'),
  amount: z
    .number()
    .min(0.01, 'Amount must be greater than 0')
    .max(10000000, 'Amount exceeds maximum allowed'),
  category: z
    .enum(['rooms', 'restaurant', 'other'], {
      errorMap: () => ({ message: 'Invalid category' }),
    }),
  paymentMethod: z
    .enum(['cash', 'card', 'check', 'bank_transfer'], {
      errorMap: () => ({ message: 'Invalid payment method' }),
    }),
  paymentStatus: z
    .enum(['paid', 'unpaid', 'upcoming'], {
      errorMap: () => ({ message: 'Invalid payment status' }),
    })
    .optional(),
  sourceLabel: z
    .string()
    .max(100, 'Source cannot exceed 100 characters')
    .optional(),
  incomeDate: z
    .string()
    .refine((date) => !isNaN(Date.parse(date)), 'Invalid date'),
  notes: z
    .string()
    .max(500, 'Notes cannot exceed 500 characters')
    .optional(),
});

export type IncomeInput = z.infer<typeof createIncomeSchema>;
