import { z } from 'zod';

export const createExpenseSchema = z.object({
  description: z
    .string()
    .min(5, 'Description must be at least 5 characters')
    .max(200, 'Description cannot exceed 200 characters'),
  amount: z
    .number()
    .min(0.01, 'Amount must be greater than 0')
    .max(10000000, 'Amount exceeds maximum allowed'),
  category: z
    .enum(['utilities', 'supplies', 'maintenance', 'payroll', 'marketing', 'other'], {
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
  vendor: z
    .string()
    .min(2, 'Vendor name must be at least 2 characters')
    .max(100, 'Vendor name cannot exceed 100 characters'),
  staffName: z
    .string()
    .max(100, 'Staff name cannot exceed 100 characters')
    .optional(),
  staffPaymentType: z
    .enum(['daily', 'advance', 'salary'], {
      errorMap: () => ({ message: 'Invalid staff payment type' }),
    })
    .optional(),
  expenseDate: z
    .string()
    .refine((date) => !isNaN(Date.parse(date)), 'Invalid date'),
  invoiceNumber: z
    .string()
    .max(50, 'Invoice number cannot exceed 50 characters')
    .optional(),
  notes: z
    .string()
    .max(500, 'Notes cannot exceed 500 characters')
    .optional(),
});

export type ExpenseInput = z.infer<typeof createExpenseSchema>;
