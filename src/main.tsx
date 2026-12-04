import { StrictMode, useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ArticleDetailsPage } from './components/ArticleDetailsPage.tsx';
import { ARTICLES } from './data/articles.ts';
import { AdminApp } from './components/admin/AdminApp.tsx';
import './index.css';

export const getArticleIdFromLocation = (): string | null => {
  try {
    const pathname = decodeURIComponent(window.location.pathname);
    const pathMatch =
      pathname.match(/^\/article\/([^/]+)\/?$/)?.[1] ||
      pathname.match(/^\/read-more\/([^/]+)\/?$/)?.[1];
    if (pathMatch) return pathMatch;

    const urlParams = new URLSearchParams(window.location.search);
    const paramId = urlParams.get('id') || urlParams.get('article');
    if (paramId) return paramId;

    const hash = decodeURIComponent(window.location.hash);
    const hashMatch =
      hash.match(/^#\/?article\/([^/]+)\/?$/)?.[1] ||
      hash.match(/^#\/read-more\/([^/]+)\/?$/)?.[1];
    if (hashMatch) return hashMatch;

    if (pathname === '/read-more') {
      return ARTICLES[0]?.id || null;
    }
  } catch {
    // fallback if URI decoding fails
  }

  return null;
};

export const navigateTo = (url: string) => {
  window.history.pushState(null, '', url);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

function Root() {
  const [, setLocationKey] = useState(0);

  useEffect(() => {
    const handleLocationChange = () => {
      setLocationKey((k) => k + 1);
    };

    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  const path = (() => { try { return decodeURIComponent(window.location.pathname); } catch { return window.location.pathname; } })();
  if (/^\/admin(\/.*)?$/.test(path)) return <AdminApp />;

  const articleId = getArticleIdFromLocation();
  if (articleId) {
    const articleItem = ARTICLES.find((item) => item.id === articleId);
    return <ArticleDetailsPage article={articleItem} articleId={articleId} />;
  }

  return <App />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
