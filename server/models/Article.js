import mongoose from 'mongoose';

const quoteSchema = new mongoose.Schema({
  sanskrit: { type: String, default: '' },
  kannada: { type: String, default: '' },
  translation: { type: String, default: '' },
}, { _id: false });

const mediaItemSchema = new mongoose.Schema({
  id: { type: String, default: '' },
  type: { type: String, enum: ['image', 'youtube', 'video', 'audio', 'link'], required: true },
  url: { type: String, required: true, trim: true },
  title: { type: String, default: '', trim: true },
  caption: { type: String, default: '', trim: true },
  /** 0 = before paragraph 1, k = after k-th paragraph, -1 = end of section */
  afterParagraph: { type: Number, default: 0 },
}, { _id: false });

const sectionSchema = new mongoose.Schema({
  heading: { type: String, default: '' },
  paragraphs: [{ type: String }],
  media: { type: [mediaItemSchema], default: [] },
  quote: { type: quoteSchema, default: null },
  keyNotes: [{ type: String }],
}, { _id: false });

const articleSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true, trim: true },
  title: { type: String, required: true, trim: true },
  subtitle: { type: String, default: '' },
  category: { type: String, default: 'ಶಂಕರತತ್ತ್ವ', trim: true },
  categories: { type: [String], default: [] },
  categoryLabel: { type: String, default: '' },
  tags: { type: [String], default: [] },
  image: { type: String, default: '/images/shankaracharya.jpg' },
  url: { type: String, default: '' },
  summary: { type: String, default: '' },
  keyPoints: [{ type: String, trim: true }],
  scriptureRef: { type: String, default: '' },
  readTime: { type: String, default: '' },
  sections: { type: [sectionSchema], default: [] },
  order: { type: Number, default: 0 },
  status: { type: String, enum: ['published', 'draft', 'unpublished'], default: 'published' },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: true, index: true },
  publishedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
  publishedAt: { type: Date, default: null },
}, { timestamps: true });

articleSchema.index({ title: 'text', summary: 'text', category: 'text', categories: 'text', tags: 'text' });
export default mongoose.model('Article', articleSchema);
