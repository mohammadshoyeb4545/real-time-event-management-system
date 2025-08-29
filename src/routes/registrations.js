import { Router } from 'express';
import Registration from '../models/Registration.js';
import { authRequired } from '../middleware/auth.js';

const router = Router();

// List my registrations
// GET /api/registrations/me
router.get('/me', authRequired, async (req, res) => {
    try {
        const regs = await Registration.find({ user: req.user._id }).populate('event');
        res.json(regs);
    } catch (e) {
        res.status(500).json({ error: 'Failed to fetch registrations' });
    }
});

export default router;
