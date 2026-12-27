import { z } from 'zod';

export const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const isoDate = z
  .string({ error: 'date obligatoire' })
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'date obligatoire (AAAA-MM-JJ)')
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, 'date invalide');

export const id = z.coerce.number().int().positive('identifiant invalide');
