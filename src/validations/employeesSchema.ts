import { z } from 'zod';

export const createEmployeeSchema = z.object({
  name: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name cannot exceed 100 characters'),
  email: z
    .string()
    .email('Invalid email format')
    .optional()
    .or(z.literal('')),
  phone: z
    .string()
    .min(1, 'Phone number is required')
    .regex(
      /^(\+94|0)?[1-9]\d{8}$/,
      'Invalid phone number format (Sri Lankan: +94XXXXXXXXX or 0XXXXXXXXX)'
    ),
  salary: z
    .number()
    .min(0, 'Salary cannot be negative')
    .max(10000000, 'Salary exceeds maximum allowed'),
  salaryType: z
    .enum(['monthly', 'daily', 'hourly'], {
      errorMap: () => ({ message: 'Invalid salary type' }),
    }),
  salaryAdvance: z
    .number()
    .min(0, 'Salary advance cannot be negative')
    .max(10000000, 'Salary advance exceeds maximum allowed'),
  department: z
    .enum(['kitchen', 'service', 'management', 'admin'], {
      errorMap: () => ({ message: 'Invalid department' }),
    }),
  role: z
    .string()
    .min(2, 'Role must be at least 2 characters')
    .max(50, 'Role cannot exceed 50 characters'),
  hireDate: z
    .string()
    .refine((date) => !isNaN(Date.parse(date)), 'Invalid date'),
  status: z
    .enum(['active', 'inactive', 'on-leave'], {
      errorMap: () => ({ message: 'Invalid status' }),
    })
    .optional(),
});

export type EmployeeInput = z.infer<typeof createEmployeeSchema>;
