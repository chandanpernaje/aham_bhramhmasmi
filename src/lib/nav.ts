/** Client-side navigation compatible with the app's popstate-based router (see main.tsx). */
export const go = (url: string) => {
  window.history.pushState(null, '', url);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0 });
};
export const linkClick = (url: string) => (e: React.MouseEvent) => {
  if (e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); go(url); }
};
