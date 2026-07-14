import { z } from 'zod';

export const orderItemSchema = z.object({
  id: z.string().min(1, 'Item ID is required'),
  quantity: z
    .number()
    .min(1, 'Quantity must be at least 1')
    .max(999, 'Quantity cannot exceed 999'),
  specialInstructions: z.string().optional(),
});

export const createOrderSchema = z.object({
  customerName: z
    .string()
    .min(2, 'Customer name must be at least 2 characters')
    .max(100, 'Customer name cannot exceed 100 characters'),
  phone: z
    .string()
    .min(1, 'Phone number is required')
    .regex(
      /^(\+94|0)?[1-9]\d{8}$/,
      'Invalid phone number format (Sri Lankan: +94XXXXXXXXX or 0XXXXXXXXX)'
    ),
  address: z
    .string()
    .min(5, 'Address must be at least 5 characters')
    .max(200, 'Address cannot exceed 200 characters'),
  notes: z.string().max(500, 'Notes cannot exceed 500 characters').optional(),
  items: z
    .array(orderItemSchema)
    .min(1, 'At least one item is required'),
  paymentMethod: z
    .enum(['cash', 'card', 'online'], {
      errorMap: () => ({ message: 'Invalid payment method' }),
    }),
});

export type OrderInput = z.infer<typeof createOrderSchema>;
export type OrderItem = z.infer<typeof orderItemSchema>;
