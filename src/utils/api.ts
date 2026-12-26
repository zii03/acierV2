let jeton = '';

async function appel<T>(url: string, corps?: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(url, corps === undefined
      ? { cache: 'no-store' }
      : { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Jeton': jeton }, body: JSON.stringify(corps) });
  } catch {
    throw new ApiError(0, 'Connexion impossible. Vérifiez votre réseau et réessayez.');
  }
  const data = await r.json().catch(() => null);
  if (!r.ok || data === null) throw new ApiError(r.status, data?.erreur ?? 'Le serveur ne répond pas.');
  return data as T;
}

export class ApiError extends Error {
  constructor(public statut: number, message: string) { super(message); }
}

export const api = {
  catalogue: <T>() => appel<T>('/api/catalogue.php'),
  commander: <T>(paiement: 'livraison' | 'edahabia', corps: unknown) =>
    appel<T>(paiement === 'edahabia' ? '/api/checkout.php' : '/api/commande.php', corps),
  async session() {
    const s = await appel<{ connecte: boolean; jeton: string }>('/api/admin.php?a=session');
    jeton = s.jeton;
    return s.connecte;
  },
  etat: <T>(auto = false) => appel<T>(`/api/admin.php?a=etat${auto ? '&auto=1' : ''}`),
  admin: <T>(action: string, corps: unknown = {}) => appel<T>(`/api/admin.php?a=${action}`, corps),
};
