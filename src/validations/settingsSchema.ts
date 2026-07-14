import { z } from 'zod';

export const settingsSchema = z.object({
  restaurantName: z
    .string()
    .min(2, 'Restaurant name must be at least 2 characters')
    .max(100, 'Restaurant name cannot exceed 100 characters'),
  restaurantPhone: z
    .string()
    .min(1, 'Phone is required')
    .regex(
      /^(\+94|0)?[1-9]\d{8}$/,
      'Invalid phone number format (Sri Lankan: +94XXXXXXXXX or 0XXXXXXXXX)'
    ),
  restaurantEmail: z
    .string()
    .min(1, 'Email is required')
    .email('Invalid email format'),
  restaurantAddress: z
    .string()
    .min(5, 'Address must be at least 5 characters')
    .max(200, 'Address cannot exceed 200 characters'),
  taxRate: z
    .number()
    .min(0, 'Tax rate cannot be negative')
    .max(100, 'Tax rate cannot exceed 100%'),
  serviceCharge: z
    .number()
    .min(0, 'Service charge cannot be negative')
    .max(100, 'Service charge cannot exceed 100%'),
  currency: z
    .string()
    .length(3, 'Currency code must be 3 characters'),
  openingTime: z
    .string()
    .regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:MM)'),
  closingTime: z
    .string()
    .regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:MM)'),
  maxCover: z
    .number()
    .min(1, 'Max cover must be at least 1')
    .max(300, 'Max cover cannot exceed 300'),
  enableLoyalty: z.boolean().optional(),
  enableReservations: z.boolean().optional(),
  enableKiosk: z.boolean().optional(),
}).refine((data) => {
  const opening = parseInt(data.openingTime.replace(':', ''));
  const closing = parseInt(data.closingTime.replace(':', ''));
  return closing > opening;
}, {
  message: 'Closing time must be after opening time',
  path: ['closingTime'],
});

export type SettingsInput = z.infer<typeof settingsSchema>;
