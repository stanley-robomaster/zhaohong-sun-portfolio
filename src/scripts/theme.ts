import { resolveTheme, type Theme } from '../lib/theme';

const storageKey = 'zhaohong-theme';
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');

function savedTheme(): string | null {
  try {
    return localStorage.getItem(storageKey);
  } catch {
    return null;
  }
}

function updateButton() {
  const dark = document.documentElement.dataset.theme === 'dark';
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]')) {
    const label = dark ? 'Switch to light mode' : 'Switch to dark mode';
    button.setAttribute('aria-label', label);
    button.setAttribute('aria-pressed', String(dark));
    button.title = label;
  }
}

function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  updateButton();
}

function followPreference() {
  setTheme(resolveTheme(savedTheme(), systemTheme.matches));
}

document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element) || !event.target.closest('[data-theme-toggle]')) return;
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem(storageKey, next);
  } catch {
    // The switch still works for this page when storage is unavailable.
  }
  setTheme(next);
});

systemTheme.addEventListener('change', () => {
  if (savedTheme() === null) followPreference();
});

document.addEventListener('astro:before-swap', (event) => {
  const nextPage = (event as Event & { newDocument: Document }).newDocument;
  nextPage.documentElement.dataset.theme = resolveTheme(savedTheme(), systemTheme.matches);
});

document.addEventListener('astro:page-load', followPreference);
followPreference();
