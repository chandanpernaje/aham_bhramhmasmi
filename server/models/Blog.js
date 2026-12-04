import mongoose from 'mongoose';

const bibliographySchema = new mongoose.Schema({
  text: { type: String, trim: true },
  url: { type: String, trim: true },
  type: { type: String, enum: ['book', 'article', 'website', 'scripture', 'other'], default: 'other' },
  visible: { type: Boolean, default: true },
}, { _id: false });

const blogSchema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
  title: { type: String, required: true, trim: true, maxlength: 240 },
  summary: { type: String, default: '', maxlength: 1000 },
  content: { type: String, required: true },
  language: { type: String, enum: ['kn', 'sa', 'en'], default: 'kn' },
  translatedHeadings: { type: Map, of: String, default: {} },
  author: { type: String, default: '' },
  category: { type: String, default: 'ಸಾಮಾನ್ಯ' },
  tags: [{ type: String, trim: true, lowercase: true }],
  quotation: { type: String, default: '' },
  bibliography: { type: [bibliographySchema], default: [] },
  bibliographyVisible: { type: Boolean, default: true },
  bibliographyListType: { type: String, enum: ['ordered', 'unordered'], default: 'ordered' },
  status: { type: String, enum: ['draft', 'pending', 'published', 'rejected'], default: 'draft' },
  submittedBy: { type: String, default: '' },
  publishedAt: { type: Date },
}, { timestamps: true, toJSON: { flattenMaps: true } });

blogSchema.index({ title: 'text', summary: 'text', content: 'text', tags: 'text', author: 'text' });
export default mongoose.model('Blog', blogSchema);
