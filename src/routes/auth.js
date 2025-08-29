import { Router } from 'express';
import User from '../models/User.js';
import { signToken } from '../middleware/auth.js';

const router = Router();

// POST /api/auth/register
router.post('/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password)
            return res.status(400).json({ error: 'Missing fields' });

        const exists = await User.findOne({ email });
        if (exists)
            return res.status(409).json({ error: 'Email already registered' });

        const user = await User.create({ name, email, password });
        const token = signToken(user);
        res.status(201).json({
            user: { id: user._id, name: user.name, email: user.email },
            token,
        });
    } catch (e) {
        res.status(500).json({ error: 'Registration failed' });
    }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email }).select('+password');
        if (!user)
            return res.status(401).json({ error: 'Invalid credentials' });
        const ok = await user.comparePassword(password);
        if (!ok)
            return res.status(401).json({ error: 'Invalid credentials' });
        const token = signToken(user);
        res.json({
            user: { id: user._id, name: user.name, email: user.email },
            token,
        });
    } catch (e) {
        res.status(500).json({ error: 'Login failed' });
    }
});

export default router;