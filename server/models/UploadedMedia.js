import mongoose from 'mongoose';

const uploadedMediaSchema = new mongoose.Schema({
  filename: { type: String, required: true, unique: true, trim: true },
  mimeType: { type: String, default: 'application/octet-stream' },
  mediaType: { type: String, enum: ['image', 'audio', 'video'], default: 'image' },
  size: { type: Number, default: 0 },
  data: { type: Buffer, required: true },
}, { timestamps: true });

export default mongoose.model('UploadedMedia', uploadedMediaSchema);
