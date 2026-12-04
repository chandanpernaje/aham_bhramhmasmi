import mongoose from 'mongoose';

const playlistSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '', trim: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: true, index: true },
  articleIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Article' }],
  accentColor: { type: String, default: '', trim: true },
}, { timestamps: true });

export default mongoose.model('Playlist', playlistSchema);
