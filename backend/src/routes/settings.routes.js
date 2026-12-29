import { Router } from 'express';
import { z } from 'zod';
import validate from '../middlewares/validate.js';
import ApiError from '../utils/ApiError.js';
import { getShelfLife, setShelfLife } from '../services/settings.service.js';

const body = z.object({ dureePeremptionJours: z.number().int().min(1).max(365) });
const adminOnly = (req, _res, next) =>
  next(req.user.role === 'Admin' ? undefined : new ApiError(403, 'Réservé aux administrateurs.'));

const router = Router();

router.get('/', (_req, res) => res.json({ dureePeremptionJours: getShelfLife() }));
router.put('/', adminOnly, validate({ body }), (req, res) =>
  res.json({ dureePeremptionJours: setShelfLife(req.validated.body.dureePeremptionJours) }));

export default router;
