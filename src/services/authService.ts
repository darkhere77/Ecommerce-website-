import { signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import type { Address, ApiResponse, User } from '../types';
import { apiFetch } from './apiClient';
import { fail } from './storage';

export const authService = {
  async signInWithGoogle(): Promise<ApiResponse<User>> {
    try {
      await signInWithPopup(auth, googleAuthProvider);
      const res = await apiFetch<{ user: User }>('/api/users/me', { requireAuth: true });
      if (!res.success || !res.data) {
        await signOut(auth).catch(() => {});
        return fail(res.error || 'Could not sign in.');
      }
      return { success: true, data: res.data.user };
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user') {
        return fail('Google sign-in popup was closed before completion.');
      }
      if (code === 'auth/popup-blocked') {
        return fail('Browser blocked the Google sign-in popup. Please allow popups and try again.');
      }
      return fail('Google sign-in failed. Please try again.');
    }
  },

  async getCurrentUser(): Promise<ApiResponse<User | null>> {
    if (!auth.currentUser) {
      return { success: true, data: null };
    }
    const res = await apiFetch<{ user: User }>('/api/users/me', { requireAuth: true });
    if (!res.success || !res.data) {
      return fail(res.error || 'Session verification failed.');
    }
    return { success: true, data: res.data.user };
  },

  async logout(): Promise<ApiResponse<boolean>> {
    try {
      await signOut(auth);
      return { success: true, data: true };
    } catch {
      return fail('Sign out failed.');
    }
  },

  async updateProfile(
    _userId: string,
    updates: { name: string; phone: string }
  ): Promise<ApiResponse<User>> {
    const res = await apiFetch<{ user: User }>('/api/users/me', {
      method: 'PATCH',
      requireAuth: true,
      body: JSON.stringify(updates),
    });
    if (!res.success || !res.data) {
      return fail(res.error || 'Could not update profile.');
    }
    return { success: true, data: res.data.user };
  },

  async getAddresses(_userId: string): Promise<ApiResponse<Address[]>> {
    const res = await apiFetch<{ addresses: Address[] }>('/api/addresses', {
      requireAuth: true,
    });
    if (!res.success || !res.data) {
      return fail(res.error || 'Could not load addresses.');
    }
    return { success: true, data: res.data.addresses };
  },

  async saveAddress(
    _userId: string,
    input: Omit<Address, 'id' | 'userId'> & { id?: string }
  ): Promise<ApiResponse<Address>> {
    const payload = {
      ...input,
      id: input.id ? Number(input.id) : undefined,
    };
    const res = await apiFetch<{ address: Address }>('/api/addresses', {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify(payload),
    });
    if (!res.success || !res.data) {
      return fail(res.error || 'Could not save address.');
    }
    return { success: true, data: res.data.address };
  },

  async deleteAddress(_userId: string, addressId: string): Promise<ApiResponse<boolean>> {
    const res = await apiFetch<{ deleted: boolean }>(
      `/api/addresses/${encodeURIComponent(addressId)}`,
      {
        method: 'DELETE',
        requireAuth: true,
      }
    );
    if (!res.success) return fail(res.error || 'Could not remove address.');
    return { success: true, data: true };
  },

  async getAllUsers(): Promise<ApiResponse<User[]>> {
    const res = await apiFetch<{ users: User[] }>('/api/users', {
      requireAuth: true,
    });
    if (!res.success || !res.data) {
      return fail(res.error || 'Could not load customers.');
    }
    return { success: true, data: res.data.users };
  },

  async toggleBlockUser(
    _actorEmail: string,
    targetUserId: string
  ): Promise<ApiResponse<User>> {
    const res = await apiFetch<{ user: User }>(
      `/api/users/${encodeURIComponent(targetUserId)}/block`,
      {
        method: 'PATCH',
        requireAuth: true,
      }
    );
    if (!res.success || !res.data) {
      return fail(res.error || 'Could not update customer status.');
    }
    return { success: true, data: res.data.user };
  },
};
