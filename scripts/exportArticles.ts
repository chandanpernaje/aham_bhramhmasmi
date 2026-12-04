import { ARTICLES } from '../src/data/articles.ts';
import { ARTICLE_DETAILS } from '../src/data/articleDetails.ts';
import fs from 'node:fs';
import path from 'node:path';

const combined = ARTICLES.map((art, index) => {
  const detail = ARTICLE_DETAILS[art.id] || { sections: [] };
  return {
    id: art.id,
    title: art.title,
    subtitle: detail.subtitle || '',
    category: art.category,
    categoryLabel: art.categoryLabel || art.category,
    image: art.image || '/images/shankaracharya.jpg',
    url: art.url || '',
    summary: art.summary || '',
    keyPoints: art.keyPoints || [],
    scriptureRef: art.scriptureRef || '',
    readTime: art.readTime || '೮ ನಿಮಿಷ ಓದು',
    sections: detail.sections || [],
    order: index,
    status: 'published'
  };
});

const outDir = path.resolve(process.cwd(), 'server', 'data');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'initialArticles.json'), JSON.stringify(combined, null, 2), 'utf8');
console.log('SUCCESS: Exported', combined.length, 'articles to server/data/initialArticles.json');
