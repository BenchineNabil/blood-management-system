import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import authRoutes from './auth.routes.js';
import bagsRoutes from './bags.routes.js';
import donationsRoutes from './donations.routes.js';
import donorsRoutes from './donors.routes.js';
import questionnaireRoutes from './questionnaire.routes.js';
import settingsRoutes from './settings.routes.js';
import statsRoutes from './stats.routes.js';

const router = Router();

router.use('/auth', authRoutes);

// Everything below requires a logged-in user.
router.use(requireAuth);
router.use('/bags', bagsRoutes);
router.use('/donations', donationsRoutes);
router.use('/donors', donorsRoutes);
router.use('/questionnaire', questionnaireRoutes);
router.use('/settings', settingsRoutes);
router.use('/stats', statsRoutes);

export default router;
