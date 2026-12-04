import mongoose from 'mongoose';

const dashboardThemeSchema = new mongoose.Schema({
  accentColor: { type: String, default: '#c6923b', trim: true },
  surfaceTint: { type: String, default: '#faf7f2', trim: true },
  headerStyle: {
    type: String,
    enum: ['classic', 'gradient', 'bordered', 'minimal'],
    default: 'classic',
  },
  welcomeTitle: { type: String, default: '', trim: true },
  welcomeSubtitle: { type: String, default: '', trim: true },
  avatarUrl: { type: String, default: '/images/shankaracharya.jpg', trim: true },
  badgeText: { type: String, default: '', trim: true },
}, { _id: false });

const adminSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['super_admin', 'admin'], default: 'admin' },
  active: { type: Boolean, default: true },
  bio: { type: String, default: '', trim: true },
  dashboardConfig: { type: dashboardThemeSchema, default: () => ({}) },
}, { timestamps: true });

export default mongoose.model('Admin', adminSchema);
