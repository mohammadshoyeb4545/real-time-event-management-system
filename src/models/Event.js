import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true },
        description: { type: String, default: '' },
        type: { type: String, enum: ['meetup', 'webinar', 'party', 'other'], default: 'other' },
        startTime: { type: Date, required: true },
        endTime: { type: Date, required: true },
        location: {
            // For webinars, you can store a URL here
            address: { type: String, default: '' },
            lat: { type: Number },
            lng: { type: Number }
        },
        capacity: { type: Number, default: 0 },
        organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        isPublic: { type: Boolean, default: true },
        tags: [{ type: String }]
    },
    { timestamps: true }
);

// text index for simple search
eventSchema.index({ title: 'text', description: 'text', tags: 1, type: 1 });

export default mongoose.model('Event', eventSchema);
