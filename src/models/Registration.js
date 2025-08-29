import mongoose from 'mongoose';

const registrationSchema = new mongoose.Schema(
    {
        event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        status: { type: String, enum: ['joined', 'cancelled', 'waitlisted'], default: 'joined' },
        checkInAt: { type: Date }
    },
    { timestamps: true }
);

registrationSchema.index({ event: 1, user: 1 }, { unique: true });

export default mongoose.model('Registration', registrationSchema);
