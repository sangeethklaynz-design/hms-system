import { z } from 'zod';

/** Departments that own / consume inventory stock */
export const INVENTORY_DEPARTMENTS = [
  'Kitchen',
  'Restaurant',
  'Hotel',
  'Bar',
  'Maintenance',
  'Pool',
  'Housekeeping',
  'Spa',
  'Front Office',
] as const;

export type InventoryDepartment = (typeof INVENTORY_DEPARTMENTS)[number];

export const createInventoryItemSchema = z.object({
  name: z
    .string()
    .min(2, 'Item name must be at least 2 characters')
    .max(100, 'Item name cannot exceed 100 characters'),
  category: z
    .string()
    .min(1, 'Category is required'),
  department: z
    .string()
    .min(1, 'Department is required'),
  quantity: z
    .number()
    .min(0, 'Quantity cannot be negative')
    .max(999999, 'Quantity exceeds maximum allowed'),
  unit: z
    .string()
    .min(1, 'Unit is required'),
  costPrice: z
    .number()
    .min(0, 'Cost price cannot be negative'),
  sellingPrice: z
    .number()
    .min(0, 'Selling price cannot be negative'),
  reorderLevel: z
    .number()
    .min(0, 'Reorder level cannot be negative'),
  supplier: z
    .string()
    .max(100, 'Supplier name cannot exceed 100 characters')
    .optional(),
  location: z
    .string()
    .max(100, 'Location cannot exceed 100 characters')
    .optional(),
  expiryDate: z
    .string()
    .refine((date) => date === '' || !isNaN(Date.parse(date)), 'Invalid date')
    .optional(),
  notes: z
    .string()
    .max(500, 'Notes cannot exceed 500 characters')
    .optional(),
}).refine((data) => data.sellingPrice >= data.costPrice, {
  message: 'Selling price must be greater than or equal to cost price',
  path: ['sellingPrice'],
});

export type InventoryItemInput = z.infer<typeof createInventoryItemSchema>;
