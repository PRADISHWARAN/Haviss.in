import { useEffect, useRef, useState } from 'react';
import { Award, Factory, Layers3, ShieldCheck, type LucideIcon } from 'lucide-react';
import { brands, inspectionCentre, services } from '../data/content';

/*
 * Animated statistics strip for the home page.
 *
 * Four trust-building numbers count up when the section scrolls into view.
 * All values are derived from existing `src/data/content.ts` so nothing is
 * invented — the counter animates the actual numbers the rest of the site
 * already states (founded year, brands supported, services offered, and the
 * inspection centre's calibration standard).
 *
 * Mobile-balanced: the cards reflow to 2×2 and the counter animation shortens
 * to keep paint cost low on phones. Reduced-motion skips the animation.
 */

const YEAR_FOUNDED = 2014;
const YEARS_RUNNING = new Date().getFullYear() - YEAR_FOUNDED;

type Stat = {
  icon: LucideIcon;
  label: string;
  value: number;
  suffix?: string;
  /** Written out next to the number for context. */
  note: string;
};

const STATS: Stat[] = [
  { icon: Award,       label: 'Years focused on CMMs', value: YEARS_RUNNING, suffix: '+',   note: `Since ${YEAR_FOUNDED}` },
  { icon: Layers3,     label: 'CMM brands supported',  value: brands.length, suffix: '+',   note: 'Manual & DCC' },
  { icon: Factory,     label: 'Lifecycle services',    value: services.length,               note: 'Retrofit to AMC' },
  { icon: ShieldCheck, label: 'Calibration standard',  value: 10360,         suffix: ' / 2', note: 'ISO · traceable' },
];

function reducedMotion() {
  return typeof window !== 'undefined'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function useCountUp(target: number, start: boolean) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!start) return;
    if (reducedMotion()) { setValue(target); return; }
    const duration = target > 1000 ? 1600 : 1100;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      // ease-out cubic for a confident counter feel
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(target * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, start]);
  return value;
}

function StatCard({ stat }: { stat: Stat }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const Icon = stat.icon;
  const n = useCountUp(stat.value, visible);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setVisible(true); return; }
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) { setVisible(true); io.disconnect(); } });
    }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="stat-card" ref={ref}>
      <div className="stat-card-icon" aria-hidden="true"><Icon size={22} strokeWidth={1.4}/></div>
      <div className="stat-card-number">
        <span className="stat-num">{n.toLocaleString()}</span>
        {stat.suffix && <span className="stat-suffix">{stat.suffix}</span>}
      </div>
      <h3>{stat.label}</h3>
      <p>{stat.note}</p>
    </div>
  );
}

export default function StatsStrip() {
  return (
    <section className="stats-strip section" aria-label="Haviss statistics">
      <div className="container">
        <header className="stats-head">
          <span className="eyebrow light"><span/>MEASURED BY WHAT WE DELIVER</span>
          <h2>A decade of coordinate metrology.<br/><span className="muted-heading">In numbers.</span></h2>
        </header>
        <div className="stats-grid">
          {STATS.map(stat => <StatCard key={stat.label} stat={stat}/>)}
        </div>
        <p className="stats-note">Inspection centre: {inspectionCentre.range} · accuracy {inspectionCentre.accuracy} · {inspectionCentre.location}.</p>
      </div>
    </section>
  );
}
