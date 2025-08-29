import { Router } from 'express';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import { authRequired } from '../middleware/auth.js';
import { io } from '../server.js';

const router = Router();

// Create Event
// POST /api/events
router.post('/', authRequired, async (req, res) => {
    try {
        const data = { ...req.body, organizer: req.user._id };
        if (!data.title || !data.startTime || !data.endTime)
            return res.status(400).json({ error: 'title, startTime, endTime are required' });
        const event = await Event.create(data);

        // Notify in real-time
        io.emit('event:created', { id: event._id, title: event.title });

        res.status(201).json(event);
    } catch (e) {
        res.status(500).json({ error: 'Failed to create event' });
    }
});

// List/Search Events
// GET /api/events?query=&type=&from=&to=&organizer=
router.get('/', async (req, res) => {
    try {
        const { query, type, from, to, organizer } = req.query;
        const filter = {};
        if (query) filter.$text = { $search: query };
        if (type) filter.type = type;
        if (organizer) filter.organizer = organizer;
        if (from || to) {
            filter.startTime = {};
            if (from) filter.startTime.$gte = new Date(from);
            if (to) filter.startTime.$lte = new Date(to);
        }

        const events = await Event.find(filter).sort({ startTime: 1 }).populate('organizer', 'name email');
        res.json(events);
    } catch (e) {
        res.status(500).json({ error: 'Failed to fetch events' });
    }
});

// Get Single Event
// GET /api/events/:id
router.get('/:id', async (req, res) => {
    try {
        const event = await Event.findById(req.params.id).populate('organizer', 'name email');
        if (!event) return res.status(404).json({ error: 'Event not found' });
        res.json(event);
    } catch (e) {
        res.status(500).json({ error: 'Failed to fetch event' });
    }
});

// Update Event (Organizer only)
// PATCH /api/events/:id
router.patch('/:id', authRequired, async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);
        if (!event) return res.status(404).json({ error: 'Event not found' });
        if (String(event.organizer) !== String(req.user._id))
            return res.status(403).json({ error: 'Not the organizer' });

        const allowed = ['title', 'description', 'type', 'startTime', 'endTime', 'location', 'capacity', 'isPublic', 'tags'];
        for (const k of allowed) if (k in req.body) event[k] = req.body[k];
        await event.save();

        io.emit('event:updated', { id: event._id });

        res.json(event);
    } catch (e) {
        res.status(500).json({ error: 'Failed to update event' });
    }
});

// Delete Event (Organizer only)
// DELETE /api/events/:id
router.delete('/:id', authRequired, async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);
        if (!event) return res.status(404).json({ error: 'Event not found' });
        if (String(event.organizer) !== String(req.user._id))
            return res.status(403).json({ error: 'Not the organizer' });

        await Registration.deleteMany({ event: event._id });
        await event.deleteOne();

        io.emit('event:deleted', { id: req.params.id });

        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: 'Failed to delete event' });
    }
});

// Join Event
// POST /api/events/:id/join
router.post('/:id/join', authRequired, async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);
        if (!event) return res.status(404).json({ error: 'Event not found' });

        const count = await Registration.countDocuments({ event: event._id, status: 'joined' });
        let status = 'joined';
        if (event.capacity && count >= event.capacity) status = 'waitlisted';

        const reg = await Registration.findOneAndUpdate(
            { event: event._id, user: req.user._id },
            { $setOnInsert: { status } },
            { upsert: true, new: true }
        );

        io.emit('event:joined', { eventId: event._id, userId: String(req.user._id), status: reg.status });

        res.status(201).json(reg);
    } catch (e) {
        res.status(500).json({ error: 'Failed to join event' });
    }
});

// Leave Event (cancel registration)
// POST /api/events/:id/leave
router.post('/:id/leave', authRequired, async (req, res) => {
    try {
        const reg = await Registration.findOneAndDelete({ event: req.params.id, user: req.user._id });
        if (!reg) return res.status(404).json({ error: 'You are not registered' });

        io.emit('event:left', { eventId: req.params.id, userId: String(req.user._id) });

        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: 'Failed to leave event' });
    }
});

// List attendees for an event
// GET /api/events/:id/attendees
router.get('/:id/attendees', authRequired, async (req, res) => {
    try {
        const attendees = await Registration.find({ event: req.params.id, status: { $in: ['joined', 'waitlisted'] } })
            .populate('user', 'name email')
            .lean();
        res.json(attendees);
    } catch (e) {
        res.status(500).json({ error: 'Failed to fetch attendees' });
    }
});

// Check-in attendee (Organizer only)
// POST /api/events/:id/checkin/:userId
router.post('/:id/checkin/:userId', authRequired, async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);
        if (!event) return res.status(404).json({ error: 'Event not found' });
        if (String(event.organizer) !== String(req.user._id))
            return res.status(403).json({ error: 'Not the organizer' });

        const reg = await Registration.findOneAndUpdate(
            { event: event._id, user: req.params.userId },
            { checkInAt: new Date() },
            { new: true }
        );
        if (!reg) return res.status(404).json({ error: 'Registration not found' });

        io.emit('event:checkin', { eventId: event._id, userId: String(req.params.userId), checkInAt: reg.checkInAt });

        res.json(reg);
    } catch (e) {
        res.status(500).json({ error: 'Failed to check in attendee' });
    }
});

export default router;
