import type { ArticleSectionDetail } from './articleDetails';

export type ArticleCategory = 'ಸೌಂದರ್ಯಲಹರೀ' | 'ಸಾಮೋಪಾಸನೆ' | 'ಗರುಡಪುರಾಣ' | 'ಶಂಕರತತ್ತ್ವ' | string;

export interface ArticleOwnerRef {
  _id: string;
  name: string;
  email: string;
  role: 'super_admin' | 'admin';
  dashboardConfig?: {
    accentColor?: string;
    badgeText?: string;
    avatarUrl?: string;
  };
}

export interface ArticleItem {
  _id?: string;
  id: string;
  title: string;
  subtitle?: string;
  category: ArticleCategory;
  categories?: ArticleCategory[];
  categoryLabel: string;
  tags?: string[];
  image: string;
  url?: string;
  summary: string;
  keyPoints?: string[];
  scriptureRef?: string;
  readTime?: string;
  sections?: ArticleSectionDetail[];
  order?: number;
  status?: 'published' | 'draft' | 'unpublished';
  ownerId?: string | ArticleOwnerRef;
  publishedBy?: string | { _id?: string; name: string } | null;
  publishedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export const ARTICLES: ArticleItem[] = [
  {
    id: 'vamadevya-samopasana',
    title: 'ವಾಮದೇವ್ಯ ಸಾಮೋಪಾಸನಾ ವಿಮರ್ಶೆ',
    category: 'ಸಾಮೋಪಾಸನೆ',
    categoryLabel: 'ಸಾಮೋಪಾಸನೆ',
    image: '/images/shankaracharya.jpg',
    url: 'https://www.facebook.com/share/p/1JJhbdPCiV/',
    summary: 'ಛಾಂದೋಗ್ಯೋಪನಿಷತ್ತಿನ ವಾಮದೇವ್ಯ ಸಾಮೋಪಾಸನೆಯ ಶಾಸ್ತ್ರೀಯ ಅರ್ಥ, ಪ್ರಕ್ರಿಯೆ ಮತ್ತು ಆಧ್ಯಾತ್ಮಿಕ ದೃಷ್ಟಿಕೋನದ ಸಮಗ್ರ ವಿಮರ್ಶೆ. ಉಪಾಸನೆಯ ಗೂಢ ತತ್ತ್ವಗಳನ್ನು ವೈದಿಕ ಸಂಪ್ರದಾಯಾನುಸಾರ ಸ್ಪಷ್ಟಪಡಿಸುವ ವಿದ್ವತ್ಪೂರ್ಣ ಲೇಖನ.',
    keyPoints: [
      'ಛಾಂದೋಗ್ಯೋಪನಿಷತ್ತಿನ ವಾಮದೇವ್ಯ ಸಾಮದ ರಹಸ್ಯ',
      'ಉಪಾಸನಾ ಕಾಂಡದಲ್ಲಿನ ವಿಧಿನಿಷೇಧಗಳ ಶಾಸ್ತ್ರೀಯ ವಿವೇಚನೆ',
      'ಆದಿ ಶಂಕರ ಭಗವತ್ಪಾದರ ಭಾಷ್ಯದ ಬೆಳಕಿನಲ್ಲಿ ಸಮನ್ವಯ'
    ],
    scriptureRef: 'ಛಾಂದೋಗ್ಯೋಪನಿಷತ್ (೨.೧೩)',
    readTime: '೭ ನಿಮಿಷ ಓದು'
  },
  {
    id: 'saundarya-lahari-akshepa',
    title: 'ಸೌಂದರ್ಯಲಹರೀ–ಆಕ್ಷೇಪ–ನಿರಾಕರಣಮ್',
    category: 'ಸೌಂದರ್ಯಲಹರೀ',
    categoryLabel: 'ಸೌಂದರ್ಯಲಹರೀ',
    image: '/images/devi.jpg',
    url: 'https://www.facebook.com/share/p/1JwJuE83uG/',
    summary: 'ಶ್ರೀಮತ್ ಸೌಂದರ್ಯಲಹರೀ ಸ್ತೋತ್ರದ ಮೇಲೆ ಎತ್ತಲಾದ ವಿವಿಧ ಆಕ್ಷೇಪಗಳಿಗೆ ಶಾಸ್ತ್ರೋಕ್ತ ನಿರಾಕರಣೆ. ಭಗವತಿ ಲಲಿತಾ ಪರಮೇಶ್ವರಿಯ ತತ್ತ್ವಸ್ವರೂಪ ಮತ್ತು ಶ್ರೀ ಶಂಕರರ ಕೃತಿತ್ವದ ಪ್ರಾಮಾಣಿಕತೆಯ ವಿವರಣೆ.',
    keyPoints: [
      'ಸೌಂದರ್ಯಲಹರಿಯ ಕರ್ತೃತ್ವ ಕುರಿತಾದ ನಿರಾಧಾರ ಸಂಶಯಗಳಿಗೆ ಉತ್ತರ',
      'ಆನಂದಲಹರೀ ಮತ್ತು ಸೌಂದರ್ಯಲಹರೀ ಭಾಗಗಳ ಐಕ್ಯತೆ',
      'ಶಾಂಕರ ಸಂಪ್ರದಾಯದಲ್ಲಿ ಶಕ್ತಿತತ್ತ್ವದ ಉನ್ನತ ಸ್ಥಾನ'
    ],
    scriptureRef: 'ಸೌಂದರ್ಯಲಹರೀ ಸ್ತೋತ್ರಮ್',
    readTime: '೯ ನಿಮಿಷ ಓದು'
  },
  {
    id: 'saundarya-lahari-99-part1',
    title: 'ಸೌಂದರ್ಯಲಹರೀ–೯೯ನೆಯ ಶ್ಲೋಕದ ವ್ಯಾಖ್ಯಾನಪರಂಪರಾ-ಪರೀಕ್ಷೆ ಮತ್ತು ಪಾಠಕ್ರಮ-ವಿಚಾರ',
    category: 'ಸೌಂದರ್ಯಲಹರೀ',
    categoryLabel: 'ಸೌಂದರ್ಯಲಹರೀ',
    image: '/images/devi.jpg',
    url: 'https://www.facebook.com/share/p/1Dy2ENqX57/',
    summary: 'ಸೌಂದರ್ಯಲಹರೀ ಗ್ರಂಥದ ೯೯ನೆಯ ಶ್ಲೋಕದ ಪ್ರಾಚೀನ ಹಸ್ತಪ್ರತಿಗಳು, ವ್ಯಾಖ್ಯಾನಕಾರರ ಪರಂಪರೆ (ಲಕ್ಷ್ಮೀಧರ, ಭಾಸ್ಕರರಾಯ, ಕಾಮೇಶ್ವರ ಸೂರಿ) ಹಾಗೂ ಪಾಠಾಂತರಗಳ ಸೂಕ್ಷ್ಮ ಸಂಶೋಧನಾತ್ಮಕ ವಿವೇಚನೆ.',
    keyPoints: [
      'ಲಕ್ಷ್ಮೀಧರೀಯ ಮತ್ತು ಸುಭಗೋದಯ ವ್ಯಾಖ್ಯಾನಗಳ ತುಲನಾತ್ಮಕ ಅಧ್ಯಯನ',
      'ಪಾಠಭೇದಗಳ ಮೂಲ ಹಾಗೂ ಅವುಗಳ ಶಾಸ್ತ್ರಾರ್ಥ ಪರಿಣಾಮ',
      'ಮಂತ್ರಶಾಸ್ತ್ರದ ಚೌಕಟ್ಟಿನಲ್ಲಿ ೯೯ನೆಯ ಶ್ಲೋಕದ ಮಹತ್ತ್ವ'
    ],
    scriptureRef: 'ಸೌಂದರ್ಯಲಹರೀ (ಶ್ಲೋಕ ೯೯)',
    readTime: '೧೦ ನಿಮಿಷ ಓದು'
  },
  {
    id: 'saundarya-lahari-99-part2',
    title: '೯೯ನೆಯ ಶ್ಲೋಕದ ಆಕ್ಷೇಪ-ನಿರಾಕರಣ — ಉತ್ತರಭಾಗ',
    category: 'ಸೌಂದರ್ಯಲಹರೀ',
    categoryLabel: 'ಸೌಂದರ್ಯಲಹರೀ',
    image: '/images/devi.jpg',
    url: 'https://www.facebook.com/share/p/1Dy2ENqX57/',
    summary: '೯೯ನೆಯ ಶ್ಲೋಕದ ಕುರಿತು ಕೆಲವರು ಮುಂದಿಟ್ಟ ಅಸಂಗತ ಆಕ್ಷೇಪಗಳ ಶಾಸ್ತ್ರೀಯ ಖಂಡನೆ. ಶ್ರೀವಿದ್ಯಾ ಸಂಪ್ರದಾಯದ ಗೂಢಾರ್ಥಗಳನ್ನು ಅಲೌಕಿಕ ದೃಷ್ಟಿಯಿಂದ ನೋಡಬೇಕಾದ ಅನಿವಾರ್ಯತೆಯನ್ನು ಪ್ರತಿಪಾದಿಸುವ ಮುಂದುವರಿದ ಭಾಗ.',
    keyPoints: [
      'ಕುಂಡಲಿನೀ ಯೋಗದ ಅನುಭವದ ಬೆಳಕಿನಲ್ಲಿ ಶ್ಲೋಕಾರ್ಥ',
      'ಸ್ಥೂಲ ದೃಷ್ಟಿಯ ಆಕ್ಷೇಪಗಳಿಗೆ ಸೂಕ್ಷ್ಮ ತಾತ್ತ್ವಿಕ ಉತ್ತರ',
      'ಅದ್ವೈತ ಪರಂಪರೆಯಲ್ಲಿ ದೇವೀ ಸಾಯುಜ್ಯದ ಸ್ವರೂಪ'
    ],
    scriptureRef: 'ಸೌಂದರ್ಯಲಹರೀ (ಉತ್ತರಾರ್ಧ)',
    readTime: '೮ ನಿಮಿಷ ಓದು'
  },
  {
    id: 'saundarya-lahari-no-obscenity-1',
    title: 'ಸೌಂದರ್ಯಲಹರೀ ಮತ್ತು ಅದರ ವ್ಯಾಖ್ಯಾನಗಳಲ್ಲಿ ಅಶ್ಲೀಲಸಾಹಿತ್ಯವಿಲ್ಲ - I',
    category: 'ಸೌಂದರ್ಯಲಹರೀ',
    categoryLabel: 'ಸೌಂದರ್ಯಲಹರೀ',
    image: '/images/devi.jpg',
    url: 'https://www.facebook.com/share/p/1JwJ75W3bp/',
    summary: 'ಸೌಂದರ್ಯಲಹರಿಯಲ್ಲಿನ ಅಂಗವರ್ಣನೆಯನ್ನು ಆಧುನಿಕ ಲೌಕಿಕ ದೃಷ್ಟಿಯಿಂದ ಅಶ್ಲೀಲವೆಂದು ಕರೆಯುವ ಅಜ್ಞಾನಕ್ಕೆ ಶಾಸ್ತ್ರೀಯ ಪ್ರತ್ಯುತ್ತರ. ವೇದ, ಉಪನಿಷತ್ತುಗಳಲ್ಲಿನ ರೂಪಕ ವಿಧಾನ ಹಾಗೂ ಕಾವ್ಯಮೀಮಾಂಸೆಯ ಆಳವಾದ ಪರಿಶೀಲನೆ.',
    keyPoints: [
      'ಋಗ್ವೇದ, ಯಜುರ್ವೇದಗಳಲ್ಲಿನ ದೈವಿಕ ರೂಪಕಗಳ ವಿಶ್ಲೇಷಣೆ',
      'ಆಧ್ಯಾತ್ಮಿಕ ತತ್ತ್ವವನ್ನು ಗ್ರಹಿಸಲು ಸಾಕಾರ ವರ್ಣನೆಯ ಉಪಯುಕ್ತತೆ',
      'ಭಕ್ತನ ನಿಸ್ವಾರ್ಥ ದೇವೀ ಧ್ಯಾನ ಮತ್ತು ಮಾತೃಭಾವ'
    ],
    scriptureRef: 'ತೈತ್ತಿರೀಯ ಆರಣ್ಯಕ & ಕಾವ್ಯಪ್ರಕಾಶ',
    readTime: '೮ ನಿಮಿಷ ಓದು'
  },
  {
    id: 'saundarya-lahari-tatva-upasana-2',
    title: 'ಅಶ್ಲೀಲತೆಯ ಆರೋಪದಾಚೆ — ಸೌಂದರ್ಯಲಹರಿಯ ಶಾಸ್ತ್ರಾರ್ಥ, ತತ್ತ್ವಾರ್ಥ ಮತ್ತು ಉಪಾಸನಾರ್ಥ - II',
    category: 'ಸೌಂದರ್ಯಲಹರೀ',
    categoryLabel: 'ಸೌಂದರ್ಯಲಹರೀ',
    image: '/images/devi.jpg',
    url: 'https://www.facebook.com/share/p/1BwpjkgX9E/',
    summary: 'ಸೌಂದರ್ಯಲಹರಿಯ ದ್ವಿತೀಯ ಭಾಗದ ವಿಸ್ತೃತ ವಿಮರ್ಶೆ. ಷಟ್ಚಕ್ರ ಭೇದನ, ಶ್ರೀಚಕ್ರ ನವಾತ್ಮಕ ತತ್ತ್ವ, ಹಾಗೂ ಉಪಾಸಕನಿಗೆ ಮುಕ್ತಿ ನೀಡುವ ಪರಾಶಕ್ತಿಯ ಅದ್ವೈತ ಅನುಭೂತಿಯ ಪ್ರೌಢ ವಿಶ್ಲೇಷಣೆ.',
    keyPoints: [
      'ಮೂಲಾಧಾರದಿಂದ ಸಹಸ್ರಾರದವರೆಗಿನ ಆಂತರಿಕ ಯೋಗ ಪಯಣ',
      'ಶಿವ-ಶಕ್ತಿಯರ ಅವಿನಾಭಾವ ಸಂಬಂಧ ಮತ್ತು ಅದ್ವೈತ ರಹಸ್ಯ',
      'ಪೂರ್ವಮೀಮಾಂಸಾ ಹಾಗೂ ಉತ್ತರಮೀಮಾಂಸಾ ಪ್ರಮಾಣಗಳ ಆಧಾರ'
    ],
    scriptureRef: 'ಸೌಂದರ್ಯಲಹರೀ & ರುದ್ರಯಾಮಲ ತಂತ್ರ',
    readTime: '೧೧ ನಿಮಿಷ ಓದು'
  },
  {
    id: 'garuda-purana-maniman-1',
    title: 'ಗರುಡಪುರಾಣದ ‘ಮಣಿಮಾನ್–ಸಂಕರ’ ಶ್ಲೋಕಗಳು : ಪ್ರಕ್ಷೇಪವೇ ಅಲ್ಲವೇ? — ವಿಮರ್ಶೆ',
    category: 'ಗರುಡಪುರಾಣ',
    categoryLabel: 'ಗರುಡಪುರಾಣ',
    image: '/images/krishna.jpg',
    url: 'https://www.facebook.com/share/p/18UHUdRjJ5/',
    summary: 'ಗರುಡಪುರಾಣದಲ್ಲಿ ಕಂಡುಬರುವ ಶಂಕರರ ಬಗೆಗಿನ ಕೃತಕ ನಿಂದಾತ್ಮಕ ಶ್ಲೋಕಗಳ ಐತಿಹಾಸಿಕ ಮತ್ತು ಪಠ್ಯಶಾಸ್ತ್ರೀಯ ತನಿಖೆ. ಅವು ಪ್ರಾಚೀನ ಪುರಾಣಗಳಲ್ಲಿ ಇಲ್ಲದ ಅರ್ವಾಚೀನ ಪ್ರಕ್ಷಿಪ್ತ (interpolated) ಶ್ಲೋಕಗಳೆಂಬುದರ ನಿರೂಪಣೆ.',
    keyPoints: [
      'ಪ್ರಾಚೀನ ಕಲ್ಕತ್ತಾ, ಬಂಗಾಳಿ, ವೆಂಕಟೇಶ್ವರ ಪ್ರೆಸ್ ಮುದ್ರಣಗಳ ಹೋಲಿಕೆ',
      'ವ್ಯಾಕರಣ ದೋಷಗಳು ಹಾಗೂ ಛಂದೋಭಂಗದ ಸಾಕ್ಷ್ಯಗಳು',
      'ಮತೀಯ ದ್ವೇಷದಿಂದ ಸೇರಿಸಲಾದ ಪ್ರಕ್ಷೇಪಗಳ ಪತ್ತೆಹಚ್ಚುವಿಕೆ'
    ],
    scriptureRef: 'ಗರುಡಪುರಾಣ ಸಂಹಿತಾ ವಿಮರ್ಶೆ',
    readTime: '೧೨ ನಿಮಿಷ ಓದು'
  },
  {
    id: 'garuda-purana-pratinirasana-2',
    title: 'ಗರುಡಪುರಾಣದ ‘ಸಂಕರಾಖ್ಯ’ ವಿವಾದ — ಪ್ರತ್ಯುತ್ತರಕ್ಕೆ ಪ್ರತಿನಿರಸನ',
    category: 'ಗರುಡಪುರಾಣ',
    categoryLabel: 'ಗರುಡಪುರಾಣ',
    image: '/images/krishna.jpg',
    url: 'https://www.facebook.com/share/p/1bDQAsfDwn/',
    summary: 'ಪ್ರಕ್ಷೇಪ ವಾದವನ್ನು ಅಲ್ಲಗಳೆಯಲು ಎದುರಾಳಿಗಳು ನೀಡಿದ ಸಮರ್ಥನೆಗಳನ್ನು ವಾಕ್ಯಾರ್ಥ ಶೈಲಿಯಲ್ಲಿ ಖಂಡಿಸಿ, ಸತ್ಯವಾದ ಪುರಾಣ ಪಾಠವನ್ನು ಪ್ರಸ್ತುತಪಡಿಸುವ ತಾರ್ಕಿಕ ಪ್ರತಿವಾದ.',
    keyPoints: [
      'ಪ್ರತಿಪಕ್ಷದ ಆಕ್ಷೇಪಗಳ ಸೂಕ್ಷ್ಮ ವಿಭಜನೆ',
      'ನ್ಯಾಯ ಮತ್ತು ಮೀಮಾಂಸಾ ಶಾಸ್ತ್ರಗಳ ನಿಯಮಾನುಸಾರ ವಾದ ಮಂಡನೆ',
      'ವಿವಿಧ ಪುರಾಣಗಳ ಶೈಲಿಯೊಂದಿಗೆ ಶಂಕರವಿರೋಧಿ ಶ್ಲೋಕಗಳ ಅಸಾಂಗತ್ಯ'
    ],
    scriptureRef: 'ಪುರಾಣ ವಿಮರ್ಶಾ ಪದ್ಧತಿ',
    readTime: '೧೦ ನಿಮಿಷ ಓದು'
  },
  {
    id: 'maniman-avatara-nirasana',
    title: 'ಮಣಿಮಂತಾವತಾರ-ನಿರಸನಂ',
    category: 'ಗರುಡಪುರಾಣ',
    categoryLabel: 'ಗರುಡಪುರಾಣ',
    image: '/images/krishna.jpg',
    url: 'https://www.facebook.com/share/p/1FGUmf563F/',
    summary: 'ಭಗವಾನ್ ಆದಿ ಶಂಕರರನ್ನು ರಾಕ್ಷಸ ಮಣಿಮಂತನ ಅವತಾರವೆಂದು ಹೀಯಾಳಿಸುವ ಕಟ್ಟುಕತೆಯ ಸುಳ್ಳುಗಳನ್ನು ಪುರಾಣ ಹಾಗೂ ಇತಿಹಾಸಗಳ ಆಧಾರದ ಮೇಲೆ ಸಪ್ರಮಾಣವಾಗಿ ನಿರಸನಗೊಳಿಸುವ ಲೇಖನ.',
    keyPoints: [
      'ಮಹಾಭಾರತದ ಮಣಿಮಂತನ ಕಥೆಯ ನಿಜವಾದ ಆಶಯ',
      'ಶಂಕರ ದಿಗ್ವಿಜಯಗಳಲ್ಲಿ ಶಿವಾವತಾರವೆಂಬ ಸರ್ವಸಮ್ಮತ ದಾಖಲೆಗಳು',
      'ವೈದಿಕ ಧರ್ಮ ರಕ್ಷಣೆಯಲ್ಲಿ ಶಂಕರರ ಅಪ್ರತಿಮ ಕೊಡುಗೆ'
    ],
    scriptureRef: 'ಮಹಾಭಾರತ & ಮಾಧವೀಯ ಶಂಕರವಿಜಯ',
    readTime: '೮ ನಿಮಿಷ ಓದು'
  },
  {
    id: 'shankara-nindane-samaja-hone',
    title: 'ಶಂಕರನಿಂದನೆಯೂ ಮತ್ತು ಇಂದಿನ ಸಮಾಜದ ಜವಾಬ್ದಾರಿಯೂ',
    category: 'ಶಂಕರತತ್ತ್ವ',
    categoryLabel: 'ಶಂಕರತತ್ತ್ವ',
    image: '/images/shiva.jpg',
    url: 'https://www.facebook.com/share/p/1DZTawLP4Y/',
    summary: 'ಸನಾತನ ಧರ್ಮದ ಜ್ಯೋತಿಯನ್ನು ಬೆಳಗಿಸಿದ ಜಗದ್ಗುರು ಆದಿ ಶಂಕರಾಚಾರ್ಯರ ಮೇಲೆ ನಡೆಯುತ್ತಿರುವ ದುರುದ್ದೇಶಪೂರಿತ ನಿಂದನೆಗಳನ್ನು ತಡೆಯಲು ಪ್ರಜ್ಞಾವಂತ ಸಮಾಜವು ಕೈಗೊಳ್ಳಬೇಕಾದ ಶಾಸ್ತ್ರೀಯ ಹಾಗೂ ಸಾಂಸ್ಕೃತಿಕ ಕರ್ತವ್ಯಗಳ ಕರೆ.',
    keyPoints: [
      'ಇಂದಿನ ಡಿಜಿಟಲ್ ಯುಗದಲ್ಲಿ ಸುಳ್ಳು ಪ್ರಚಾರಗಳ ಸ್ವರೂಪ',
      'ಆಚಾರ್ಯರ ಗ್ರಂಥಗಳ ಮೂಲ ಅಧ್ಯಯನದ ಅವಶ್ಯಕತೆ',
      'ಧಾರ್ಮಿಕ ಸೌಹಾರ್ದತೆ ಮತ್ತು ಶಾಸ್ತ್ರ ಸಂವಾದದ ಘನತೆ'
    ],
    scriptureRef: 'ಸನಾತನ ಧರ್ಮ ಕರ್ತವ್ಯ ವಿಮರ್ಶೆ',
    readTime: '೬ ನಿಮಿಷ ಓದು'
  }
];
