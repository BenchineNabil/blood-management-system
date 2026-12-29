import { Router } from 'express';
import { z } from 'zod';
import validate from '../middlewares/validate.js';
import { getStats } from '../services/stats.service.js';
import { isoDate } from '../utils/schemas.js';

const router = Router();

router.get('/', validate({ query: z.object({ du: isoDate, au: isoDate }) }), (req, res) =>
  res.json(getStats(req.validated.query.du, req.validated.query.au)));

export default router;
