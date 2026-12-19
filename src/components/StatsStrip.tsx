import { CalendarDays, Layers3, ShieldCheck, Wrench } from 'lucide-react';
import { brands, company, services } from '../data/content';

const facts = [
  { icon: CalendarDays, value: company.founded, label: 'Established in Chennai' },
  { icon: Layers3, value: brands.length + '+', label: 'CMM brands supported' },
  { icon: Wrench, value: services.length, label: 'Machine services' },
  { icon: ShieldCheck, value: 'ISO 10360-2', label: 'Calibration standard' },
];

export default function StatsStrip() {
  return <section className="stats-strip" aria-label="Haviss at a glance">
    <dl className="container stats-grid">
      {facts.map(({ icon: Icon, label, value }) =>
        <div className="stat-card" key={label}>
          <dt><Icon size={24} aria-hidden="true" strokeWidth={1.6}/>{label}</dt>
          <dd>{value}</dd>
        </div>
      )}
    </dl>
  </section>;
}
