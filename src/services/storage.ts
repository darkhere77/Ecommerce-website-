import type { ApiResponse } from '../types';

export const DB_KEYS = {
  guestCart: 'lumen_guest_cart',
  guestWishlist: 'lumen_wishlist_guest',
  recentlyViewed: 'lumen_recently_viewed',
  theme: 'lumen_theme',
} as const;

export function readStore<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStore<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error('Storage write failed:', err);
  }
}

export function ok<T>(data: T): ApiResponse<T> {
  return { success: true, data };
}

export function fail<T = never>(error: string): ApiResponse<T> {
  return { success: false, error };
}
