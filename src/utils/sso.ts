import { getToken } from './auth';

export const getApiBaseUrl = (): string => {
  return (
    import.meta.env.VITE_API_URL ||
    (typeof window !== 'undefined'
      ? window.location.hostname.includes('stg')
        ? 'https://stg.engine.unisole.org'
        : window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1'
        ? 'https://api.unisole.org'
        : 'http://localhost:3000'
      : 'http://localhost:3000')
  ).replace(/\/+$/, '');
};

export type LmsTarget = 'v1' | 'v2';

export const getLmsUrl = (): string => {
  return (
    import.meta.env.VITE_LMS_URL ||
    (typeof window !== 'undefined'
      ? window.location.hostname.includes('stg')
        ? 'https://stg.lms.unisole.org'
        : window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1'
        ? 'https://lms.unisole.org'
        : 'http://localhost:5174'
      : 'http://localhost:5174')
  ).replace(/\/+$/, '');
};

export const getLmsV2Url = (): string => {
  return (
    import.meta.env.VITE_LMS_V2_URL ||
    (typeof window !== 'undefined'
      ? window.location.hostname.includes('stg')
        ? 'https://stg.live.unisole.org'
        : window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1'
        ? 'https://live.unisole.org'
        : 'http://localhost:5175'
      : 'http://localhost:5175')
  ).replace(/\/+$/, '');
};

/**
 * Decides whether a student should be routed to legacy LMS v1 (`lms.unisole.org`)
 * or new LMS v2 (`live.unisole.org`):
 * - Explicit `metadata.lmsTarget === 'v2'` / `lmsTarget === 'v2'` -> v2
 * - All college internship courses (`crs_int_*`, including BA/BSc/BCA/BCom/Music/PE) -> v2
 * - Legacy / Rs 299 / Rs 0 free-grant courses (`cs-agentic`, `cs-genai`, etc.) -> v1
 */
export function resolveLmsTarget(
  pathwayId?: string | null,
  ...records: Array<any>
): LmsTarget {
  for (const rec of records) {
    if (!rec) continue;
    const explicit =
      rec.lmsTarget ||
      rec.lms_target ||
      rec.metadata?.lmsTarget ||
      rec.metadata?.lms_target;
    if (explicit === 'v2') return 'v2';
    if (explicit === 'v1') return 'v1';
  }
  const id = String(pathwayId || '').trim().toLowerCase();
  if (id.startsWith('crs_int_') || id.startsWith('pwy_int_')) {
    return 'v2';
  }
  return 'v1';
}

export async function openLmsWithSso(
  nextPath: string = '/dashboard',
  target: LmsTarget = 'v1'
): Promise<{
  success: boolean;
  fallbackUrl: string;
  error?: string;
}> {
  const lmsUrl = target === 'v2' ? getLmsV2Url() : getLmsUrl();
  const fallbackUrl = `${lmsUrl}/login`;
  const token = getToken();

  if (!token) {
    window.location.assign(fallbackUrl);
    return { success: true, fallbackUrl };
  }

  try {
    const apiBase = getApiBaseUrl();
    const res = await fetch(`${apiBase}/api/auth/sso/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      throw new Error(`SSO code request failed (${res.status})`);
    }

    const data = await res.json();
    if (!data?.code) {
      throw new Error('No SSO code returned by server');
    }

    const targetUrl = `${lmsUrl}/sso?code=${encodeURIComponent(data.code)}&next=${encodeURIComponent(nextPath)}`;
    window.location.assign(targetUrl);
    return { success: true, fallbackUrl };
  } catch (err: any) {
    console.error('SSO handoff error:', err);
    return {
      success: false,
      fallbackUrl,
      error: err?.message || 'Could not initiate single sign-on. Redirecting to login...',
    };
  }
}
