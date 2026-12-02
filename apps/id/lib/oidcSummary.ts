import { IDENTITY, internalHeaders } from '../../frontend-main/lib/services';

/**
 * Tóm tắt một interaction OIDC đọc THEO UID (cookie `_interaction` ở host issuer không tới được cổng). `issuer` là
 * issuer đã mở luồng (TM5, ADR-0006): trùng tên chính tắc ⇒ nút đồng ý POST cùng site; issuer cũ ⇒ đi đường khẳng
 * định ký (`/api/oidc-consent-legacy`).
 */
export type OidcSummary = {
  clientName: string;
  scopes: string[];
  hint: string | null;
  issuer: string;
};

const IDP_HINTS = new Set(['google', 'github']);

export async function fetchOidcSummary(uid: string): Promise<OidcSummary | null> {
  const url = `${IDENTITY}/api/identity/oidc-summary/${encodeURIComponent(uid)}`;
  try {
    const r = await fetch(url, { headers: internalHeaders('GET', url) });
    if (!r.ok) return null;
    const d = (await r.json()) as Partial<OidcSummary>;
    return {
      clientName: String(d.clientName || ''),
      scopes: Array.isArray(d.scopes) ? d.scopes.map(String) : [],
      hint: typeof d.hint === 'string' && IDP_HINTS.has(d.hint) ? d.hint : null,
      issuer: typeof d.issuer === 'string' ? d.issuer.replace(/\/+$/, '') : '',
    };
  } catch {
    return null;
  }
}

/** URL gốc CŨ của issuer (`<gốc>/oidc` với gốc thuộc `legacy`), hoặc rỗng khi là issuer chính tắc/lạ. */
export function legacyBaseOfIssuer(issuer: string, legacy: string[]): string {
  return legacy.find((u) => `${u}/oidc` === issuer) || '';
}
