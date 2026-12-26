import { useState } from 'react';
import { Lock, ArrowRight } from 'lucide-react';

interface LoginScreenProps {
  onLogin: (motDePasse: string) => Promise<string | null>;
}

export function LoginScreen({ onLogin }: LoginScreenProps) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setError('Veuillez saisir votre mot de passe.');
      return;
    }
    setError('');
    const refus = await onLogin(password);
    if (refus) setError(refus);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0b0d11] px-4 text-neutral-100">
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#13171e] p-8">
        <div className="mb-8 text-center">
          <p className="text-2xl font-extrabold tracking-[0.32em] text-white">ACIER</p>
          <p className="mt-2 text-xs text-neutral-400">Espace d&apos;administration</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-neutral-300"
            >
              <Lock className="w-3.5 h-3.5 text-[#d8a657]" />
              <span>Mot de passe</span>
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-white/10 bg-[#0b0d11] px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-[#d8a657] focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-rose-500/40 bg-rose-950/30 px-3 py-2 text-xs font-medium text-rose-200">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#d8a657] px-4 py-2.5 text-sm font-semibold text-[#17110a] hover:bg-[#c99442] transition-colors cursor-pointer"
          >
            <span>Se connecter</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <p className="mt-6 text-center text-[11px] text-neutral-500">
          Mode aperçu : entrez n&apos;importe quel mot de passe pour ouvrir le tableau de bord.
        </p>
      </div>
    </div>
  );
}
