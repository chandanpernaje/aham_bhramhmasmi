import mongoose from 'mongoose';

const tagSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  color: { type: String, default: '#c6923b', trim: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: true, index: true },
}, { timestamps: true });

tagSchema.index({ ownerId: 1, name: 1 }, { unique: true });

export default mongoose.model('Tag', tagSchema);
