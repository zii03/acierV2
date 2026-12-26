import { useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { ArrowRight, AlertTriangle, Clock } from 'lucide-react';
import type { AdminPage, Order, PeriodDays, Product } from '../types/admin';
import {
  formatDA,
  formatNumber,
  getStatusLabel,
  getStatusToneClass,
  getStatusBarColor,
} from '../utils/format';

interface OverviewViewProps {
  orders: Order[];
  products: Product[];
  period: PeriodDays;
  onPeriodChange: (p: PeriodDays) => void;
  onNavigate: (page: AdminPage) => void;
  onJumpToOrdersFilter: (opts: { statut?: string; q?: string }) => void;
  darkMode: boolean;
}

const PERIODS: { value: PeriodDays; label: string }[] = [
  { value: 7, label: '7 jours' },
  { value: 30, label: '30 jours' },
  { value: 90, label: '90 jours' },
  { value: 0, label: 'Tout' },
];

function computePeriodStats(list: Order[]) {
  const ca = list
    .filter((o) => o.statut === 'livrée')
    .reduce((acc, o) => acc + (o.total ?? 0), 0);
  const cours = list
    .filter((o) => o.statut === 'confirmée' || o.statut === 'payée' || o.statut === 'expédiée')
    .reduce((acc, o) => acc + (o.total ?? 0), 0);
  const n = list.length;
  const nonCancelled = list.filter((o) => o.statut !== 'annulée' && o.statut !== 'non payée');
  const panier = nonCancelled.length
    ? nonCancelled.reduce((acc, o) => acc + (o.total ?? 0), 0) / nonCancelled.length
    : 0;
  const clients = new Set(list.map((o) => o.tel)).size;
  const livrees = list.filter((o) => o.statut === 'livrée').length;
  const annulees = list.filter((o) => o.statut === 'annulée' || o.statut === 'non payée').length;
  return { ca, cours, n, panier, clients, livrees, annulees };
}

function renderDeltaText(current: number, previous: number, compareActive: boolean): { text: string; tone: string } {
  if (!compareActive) return { text: 'Sur tout l\'historique', tone: 'text-neutral-500 dark:text-neutral-400' };
  if (previous === 0) {
    return current > 0
      ? { text: 'Nouveau sur la période', tone: 'text-emerald-700 dark:text-emerald-400' }
      : { text: 'Aucun changement', tone: 'text-neutral-500 dark:text-neutral-400' };
  }
  const pct = Math.round(((current - previous) / previous) * 100);
  if (pct > 0) return { text: `+${pct} % vs période préc.`, tone: 'text-emerald-700 dark:text-emerald-400' };
  if (pct < 0) return { text: `${pct} % vs période préc.`, tone: 'text-rose-700 dark:text-rose-400' };
  return { text: 'Stable vs période préc.', tone: 'text-neutral-500 dark:text-neutral-400' };
}

interface HorizontalBarListProps {
  items: { label: string; value: number; detail: string; color?: string }[];
  emptyText?: string;
}

function HorizontalBarList({ items, emptyText = 'Pas encore de données.' }: HorizontalBarListProps) {
  if (!items.length) {
    return <p className="py-6 text-center text-sm text-neutral-500 dark:text-neutral-400">{emptyText}</p>;
  }
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div key={item.label}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate font-medium text-neutral-800 dark:text-neutral-200">{item.label}</span>
            <span className="font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400 whitespace-nowrap shrink-0">
              {item.detail}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.max(4, Math.round((item.value / max) * 100))}%`,
                backgroundColor: item.color ?? '#d8a657',
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function OverviewView({
  orders,
  products,
  period,
  onPeriodChange,
  onNavigate,
  onJumpToOrdersFilter,
  darkMode,
}: OverviewViewProps) {
  const pendingCount = useMemo(
    () => orders.filter((o) => o.statut === 'à confirmer').length,
    [orders]
  );

  const missingPriceCount = useMemo(
    () => products.filter((p) => p.actif && p.prix === null).length,
    [products]
  );

  const { filtered, previous, stats, prevStats } = useMemo(() => {
    const now = Date.now();
    if (period === 0) {
      return {
        filtered: orders,
        previous: [] as Order[],
        stats: computePeriodStats(orders),
        prevStats: computePeriodStats([]),
      };
    }
    const ms = period * 24 * 60 * 60 * 1000;
    const curStart = now - ms;
    const prevStart = curStart - ms;
    const curList = orders.filter((o) => new Date(o.creeLe).getTime() >= curStart);
    const prevList = orders.filter((o) => {
      const t = new Date(o.creeLe).getTime();
      return t >= prevStart && t < curStart;
    });
    return {
      filtered: curList,
      previous: prevList,
      stats: computePeriodStats(curList),
      prevStats: computePeriodStats(prevList),
    };
  }, [orders, period]);

  const series = useMemo(() => {
    const totalDays = period === 0 ? 60 : period;
    const bucketSize = totalDays <= 14 ? 1 : totalDays <= 45 ? 3 : 7;
    const numBuckets = Math.ceil(totalDays / bucketSize);
    const buckets: { label: string; commandes: number; ca: number; start: number; end: number }[] = [];
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    for (let i = numBuckets - 1; i >= 0; i--) {
      const end = today.getTime() - i * bucketSize * 86400000;
      const start = end - bucketSize * 86400000;
      const d = new Date(end);
      const label = d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
      buckets.push({ label, commandes: 0, ca: 0, start, end });
    }

    filtered.forEach((o) => {
      const t = new Date(o.creeLe).getTime();
      const b = buckets.find((x) => t > x.start && t <= x.end);
      if (b) {
        b.commandes += 1;
        if (o.statut === 'livrée') {
          b.ca += o.total ?? 0;
        }
      }
    });

    return buckets.map(({ label, commandes, ca }) => ({ label, commandes, ca }));
  }, [filtered, period]);

  const hoursSeries = useMemo(() => {
    const tranches = [
      { label: '08h–11h', min: 8, max: 11, count: 0 },
      { label: '12h–15h', min: 12, max: 15, count: 0 },
      { label: '16h–19h', min: 16, max: 19, count: 0 },
      { label: '20h–23h', min: 20, max: 23, count: 0 },
    ];
    filtered.forEach((o) => {
      const h = new Date(o.creeLe).getHours();
      const slot = tranches.find((t) => h >= t.min && h <= t.max);
      if (slot) slot.count += 1;
    });
    return tranches;
  }, [filtered]);

  const topProducts = useMemo(() => {
    const map = new Map<string, number>();
    filtered
      .filter((o) => o.statut !== 'annulée' && o.statut !== 'non payée')
      .forEach((o) =>
        o.lignes.forEach((l) => {
          const shortName = l.nom.split(' — ')[0] ?? l.nom;
          map.set(shortName, (map.get(shortName) ?? 0) + l.quantite);
        })
      );
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([label, value]) => ({
        label,
        value,
        detail: `${value} vendue${value > 1 ? 's' : ''}`,
      }));
  }, [filtered]);

  const topWilayas = useMemo(() => {
    const map = new Map<string, number>();
    filtered.forEach((o) => map.set(o.wilaya, (map.get(o.wilaya) ?? 0) + 1));
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([label, value]) => ({
        label,
        value,
        detail: `${value} cmd`,
      }));
  }, [filtered]);

  const statusBreakdown = useMemo(() => {
    const map = new Map<Order['statut'], number>();
    filtered.forEach((o) => map.set(o.statut, (map.get(o.statut) ?? 0) + 1));
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([statut, value]) => ({
        label: getStatusLabel(statut),
        value,
        detail: `${value}`,
        color: getStatusBarColor(statut),
      }));
  }, [filtered]);

  const paymentBreakdown = useMemo(() => {
    const eda = filtered.filter((o) => o.paiement === 'edahabia').length;
    const cod = filtered.filter((o) => o.paiement === 'livraison').length;
    const total = Math.max(1, filtered.length);
    return [
      { label: 'À la livraison', value: cod, detail: `${cod} (${Math.round((cod / total) * 100)} %)` },
      { label: 'Edahabia', value: eda, detail: `${eda} (${Math.round((eda / total) * 100)} %)` },
    ];
  }, [filtered]);

  const modeBreakdown = useMemo(() => {
    const dom = filtered.filter((o) => o.mode === 'domicile').length;
    const bur = filtered.filter((o) => o.mode === 'bureau').length;
    const total = Math.max(1, filtered.length);
    return [
      { label: 'À domicile', value: dom, detail: `${dom} (${Math.round((dom / total) * 100)} %)` },
      { label: 'Point relais', value: bur, detail: `${bur} (${Math.round((bur / total) * 100)} %)` },
    ];
  }, [filtered]);

  const recentOrders = useMemo(
    () => [...orders].sort((a, b) => new Date(b.creeLe).getTime() - new Date(a.creeLe).getTime()).slice(0, 6),
    [orders]
  );

  const finishedCount = stats.livrees + stats.annulees;
  const deliveryRate = finishedCount > 0 ? Math.round((stats.livrees / finishedCount) * 100) : 0;
  const compareActive = period !== 0 && previous.length >= 0;

  const kpis = [
    {
      label: "Chiffre d'affaires livré",
      value: formatDA(stats.ca),
      sub: renderDeltaText(stats.ca, prevStats.ca, compareActive),
    },
    {
      label: 'Montant en cours',
      value: formatDA(stats.cours),
      sub: { text: 'Confirmées, payées, expédiées', tone: 'text-neutral-500 dark:text-neutral-400' },
    },
    {
      label: 'Commandes',
      value: formatNumber(stats.n),
      sub: renderDeltaText(stats.n, prevStats.n, compareActive),
    },
    {
      label: 'Panier moyen',
      value: formatDA(stats.panier),
      sub: renderDeltaText(stats.panier, prevStats.panier, compareActive),
    },
    {
      label: 'Clients uniques',
      value: formatNumber(stats.clients),
      sub: renderDeltaText(stats.clients, prevStats.clients, compareActive),
    },
    {
      label: 'Annulées / non payées',
      value: formatNumber(stats.annulees),
      sub: {
        text: `${stats.n ? Math.round((stats.annulees / stats.n) * 100) : 0} % des commandes`,
        tone: stats.annulees > 0 ? 'text-rose-700 dark:text-rose-400' : 'text-neutral-500 dark:text-neutral-400',
      },
    },
  ];

  const axisColor = darkMode ? '#939ba7' : '#646a74';
  const gridColor = darkMode ? '#252b36' : '#ebebE6';
  const tooltipBg = darkMode ? '#13171e' : '#ffffff';
  const tooltipBorder = darkMode ? '#2d3544' : '#e4e4de';

  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (deliveryRate / 100) * circumference;

  return (
    <div className="space-y-6">
      {/* Period filter + Alerts */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
            Vue d&apos;ensemble
          </h1>
          <p className="mt-0.5 text-sm text-neutral-500 dark:text-neutral-400">
            Activité commerciale et logistique de la boutique ACIER.
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#13171e] p-1 self-start sm:self-auto"
          role="tablist"
          aria-label="Période d'analyse"
        >
          {PERIODS.map((p) => {
            const active = period === p.value;
            return (
              <button
                key={p.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onPeriodChange(p.value)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0e1014] text-white dark:bg-[#d8a657] dark:text-[#17110a]'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {(pendingCount > 0 || missingPriceCount > 0) && (
        <div className="grid gap-3 md:grid-cols-2">
          {pendingCount > 0 && (
            <button
              type="button"
              onClick={() => onJumpToOrdersFilter({ statut: 'à confirmer' })}
              className="flex items-center justify-between gap-4 rounded-xl border border-amber-300/70 dark:border-amber-500/30 bg-amber-50/80 dark:bg-amber-950/25 px-4 py-3 text-left transition-colors hover:bg-amber-100/70 dark:hover:bg-amber-950/40 cursor-pointer"
            >
              <span className="flex items-center gap-3 text-sm font-medium text-amber-900 dark:text-amber-200">
                <Clock className="w-4 h-4 shrink-0 text-amber-700 dark:text-amber-400" />
                <span>
                  <span className="font-mono tabular-nums font-semibold">{pendingCount}</span> commande{pendingCount > 1 ? 's' : ''} à confirmer
                </span>
              </span>
              <span className="flex items-center gap-1 text-xs font-semibold text-amber-900 dark:text-amber-300 whitespace-nowrap shrink-0">
                Traiter <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          )}
          {missingPriceCount > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('produits')}
              className="flex items-center justify-between gap-4 rounded-xl border border-rose-300/70 dark:border-rose-500/30 bg-rose-50/80 dark:bg-rose-950/25 px-4 py-3 text-left transition-colors hover:bg-rose-100/70 dark:hover:bg-rose-950/40 cursor-pointer"
            >
              <span className="flex items-center gap-3 text-sm font-medium text-rose-900 dark:text-rose-200">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-700 dark:text-rose-400" />
                <span>
                  <span className="font-mono tabular-nums font-semibold">{missingPriceCount}</span> montre{missingPriceCount > 1 ? 's' : ''} en ligne sans prix
                </span>
              </span>
              <span className="flex items-center gap-1 text-xs font-semibold text-rose-900 dark:text-rose-300 whitespace-nowrap shrink-0">
                Corriger <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          )}
        </div>
      )}

      {/* 6 KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#13171e] p-5"
          >
            <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              {kpi.label}
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-tight tabular-nums text-neutral-900 dark:text-neutral-100">
              {kpi.value}
            </p>
            <p className={`mt-1.5 text-xs ${kpi.sub.tone}`}>
              {kpi.sub.text}
            </p>
          </div>
        ))}
      </div>

      {/* Main Chart + Delivery Gauge */}
      <div className="grid gap-4 lg:grid-cols-3 items-stretch">
        <div className="lg:col-span-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#13171e] p-5 flex flex-col">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                Évolution des commandes
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Volume de commandes enregistrées sur la période sélectionnée
              </p>
            </div>
          </div>
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="acierGoldFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#d8a657" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#d8a657" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={16}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: darkMode ? '#eceef1' : '#111318',
                  }}
                  formatter={(value, name) => {
                    if (name === 'commandes') return [String(value), 'Commandes'];
                    return [formatDA(Number(value)), 'Livré'];
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="commandes"
                  stroke="#d8a657"
                  strokeWidth={2.2}
                  fillOpacity={1}
                  fill="url(#acierGoldFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#13171e] p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              Taux de livraison
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Part des commandes terminées livrées avec succès
            </p>
          </div>

          <div className="my-4 flex items-center justify-center">
            <div className="relative h-36 w-36">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke={darkMode ? '#252b36' : '#ebebE6'}
                  strokeWidth="10"
                />
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="#d8a657"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={finishedCount > 0 ? strokeDashoffset : circumference}
                  className="transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-2xl font-bold tabular-nums text-neutral-900 dark:text-neutral-100">
                  {finishedCount > 0 ? `${deliveryRate} %` : '—'}
                </span>
              </div>
            </div>
          </div>

          <p className="text-center text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
            {stats.livrees} livrée{stats.livrees > 1 ? 's' : ''} sur {finishedCount} terminée{finishedCount > 1 ? 's' : ''}
          </p>
        </div>
      </div>

      {/* Breakdowns grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#13171e] p-5">
          <h2 className="mb-4 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Meilleures ventes
          </h2>
          <HorizontalBarList items={topProducts} />
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#13171e] p-5">
          <h2 className="mb-4 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Top wilayas
          </h2>
          <HorizontalBarList items={topWilayas} />
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#13171e] p-5">
          <h2 className="mb-4 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Statuts
          </h2>
          <HorizontalBarList items={statusBreakdown} />
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#13171e] p-5">
          <h2 className="mb-4 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Paiement & Livraison
          </h2>
          <div className="space-y-5">
            <HorizontalBarList items={paymentBreakdown} />
            <div className="border-t border-neutral-100 dark:border-neutral-800 pt-4">
              <HorizontalBarList items={modeBreakdown} />
            </div>
          </div>
        </div>

        <div className="md:col-span-1 lg:col-span-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#13171e] p-5">
          <h2 className="mb-4 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Heures des commandes
          </h2>
          <div className="h-44 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hoursSeries} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: darkMode ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)' }}
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: darkMode ? '#eceef1' : '#111318',
                  }}
                  formatter={(value) => [String(value), 'Commandes']}
                />
                <Bar dataKey="count" fill="#d8a657" radius={[6, 6, 0, 0]} maxBarSize={56} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent orders */}
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#13171e] overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 px-5 py-4">
          <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Dernières commandes
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('commandes')}
            className="text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Voir toutes les commandes →
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-100 dark:border-neutral-800 text-xs font-medium text-neutral-500 dark:text-neutral-400">
                <th className="px-5 py-3">Commande</th>
                <th className="px-5 py-3">Client</th>
                <th className="px-5 py-3">Wilaya</th>
                <th className="px-5 py-3">Statut</th>
                <th className="px-5 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {recentOrders.map((o) => (
                <tr
                  key={o.id}
                  onClick={() => onJumpToOrdersFilter({ q: o.nom })}
                  className="hover:bg-neutral-50 dark:hover:bg-white/[0.02] transition-colors cursor-pointer"
                >
                  <td className="px-5 py-3 font-mono text-xs tabular-nums text-neutral-900 dark:text-neutral-100">
                    #{o.id}
                  </td>
                  <td className="px-5 py-3 font-medium text-neutral-800 dark:text-neutral-200">
                    {o.nom}
                  </td>
                  <td className="px-5 py-3 text-neutral-500 dark:text-neutral-400">
                    {o.wilaya}
                  </td>
                  <td className={`px-5 py-3 text-xs font-semibold ${getStatusToneClass(o.statut)}`}>
                    {getStatusLabel(o.statut)}
                  </td>
                  <td className="px-5 py-3 text-right font-mono text-xs tabular-nums font-medium text-neutral-900 dark:text-neutral-100">
                    {formatDA(o.total)}
                  </td>
                </tr>
              ))}
              {recentOrders.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-sm text-neutral-500 dark:text-neutral-400">
                    Aucune commande enregistrée.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
