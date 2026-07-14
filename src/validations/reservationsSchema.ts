import { z } from 'zod';

export const createReservationSchema = z.object({
  customerName: z
    .string()
    .min(2, 'Customer name must be at least 2 characters')
    .max(100, 'Customer name cannot exceed 100 characters'),
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Invalid email format'),
  phone: z
    .string()
    .min(1, 'Phone number is required')
    .regex(
      /^(\+94|0)?[1-9]\d{8}$/,
      'Invalid phone number format (Sri Lankan: +94XXXXXXXXX or 0XXXXXXXXX)'
    ),
  preferredTableId: z
    .string()
    .optional(),
  handledBy: z
    .string()
    .min(1, 'Employee is required'),
  reservationDate: z
    .string()
    .refine((date) => !isNaN(Date.parse(date)), 'Invalid date'),
  reservationTime: z
    .string()
    .regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:MM)'),
  guestCount: z
    .number()
    .min(1, 'Guest count must be at least 1')
    .max(300, 'Guest count cannot exceed 300'),
  notes: z.string().max(500, 'Notes cannot exceed 500 characters').optional(),
  specialRequirements: z
    .string()
    .max(500, 'Special requirements cannot exceed 500 characters')
    .optional(),
}).refine((data) => {
  const selectedDate = new Date(data.reservationDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return selectedDate >= today;
}, {
  message: 'Reservation date cannot be in the past',
  path: ['reservationDate'],
});

export type ReservationInput = z.infer<typeof createReservationSchema>;
