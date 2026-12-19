import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowDown, ChevronLeft, ChevronRight, MapPin, Cpu, Truck, GraduationCap, ShieldCheck, Box, Crosshair, Repeat2 } from 'lucide-react';
import { useSiteContent } from '../lib/content-context';
import { inspectionCentre, fixtureGallery } from '../data/content';
import { FinalCTA } from '../components/Layout';
import Hero3D from '../components/Hero3D';
import StatsStrip from '../components/StatsStrip';
import BrandCarousel from '../components/BrandCarousel';

const featured = ['cmm-service', 'cmm-retrofit', 'cmm-calibration'];
const serviceLinks = [
  { to: '/services/cmm-software-upgrade', label: 'Software upgrades', Icon: Cpu },
  { to: '/services/cmm-amc', label: 'Maintenance contracts', Icon: ShieldCheck },
  { to: '/services/cmm-relocation', label: 'Machine relocation', Icon: Truck },
  { to: '/training', label: 'CMM training', Icon: GraduationCap },
];
const equipmentLinks = [
  { to: '/products/used-cmm', label: 'Buy or sell a used CMM', Icon: Repeat2 },
  { to: '/products/accessories', label: 'Probes, styli and spares', Icon: Crosshair },
  { to: '/products/consultation', label: 'CMM selection advice', Icon: Box },
];

function HomeLinks({ items }: { items: typeof serviceLinks }) {
  return <div className="home-links">
    {items.map(({ to, label, Icon }) => <Link key={to} to={to}>
      <Icon size={21} strokeWidth={1.65}/>{label}<ArrowUpRight size={17}/>
    </Link>)}
  </div>;
}

function Fixtures() {
  const [index, setIndex] = useState(0);
  const photo = fixtureGallery[index];
  const count = fixtureGallery.length;
  return <section className="section home-fixtures">
    <div className="container">
      <div className="fixture-showcase">
        <div>
          <span className="eyebrow"><span/>HAVISS MODULAR FIXTURES</span>
          <h2>Hold the part steady. Keep the probe path clear.</h2>
          <p>Build a repeatable setup with M8 base plates, stand-offs and clamps. See how the system holds a small component or an entire automotive body panel.</p>
          <Link className="button button-primary" to="/products/modular-fixtures">Explore fixture kits <ArrowUpRight size={18}/></Link>
        </div>
        <figure className="fixture-photos" aria-label="Haviss fixture applications">
          <img src={photo.src} alt={photo.alt} loading="lazy"/>
          <figcaption>
            <span aria-live="polite" aria-atomic="true"><b>{String(index + 1).padStart(2,'0')} / {String(count).padStart(2,'0')}</b>{photo.caption}</span>
            <button type="button" aria-label="Previous fixture photo" onClick={() => setIndex((index + count - 1) % count)}><ChevronLeft size={19}/></button>
            <button type="button" aria-label="Next fixture photo" onClick={() => setIndex((index + 1) % count)}><ChevronRight size={19}/></button>
          </figcaption>
        </figure>
      </div>
      <HomeLinks items={equipmentLinks}/>
    </div>
  </section>;
}

export default function Home() {
  const { services } = useSiteContent();
  return <>
    <section className="hero">
      <img className="hero-photo" src="/images/cmm-hero.webp" alt="Coordinate measuring machine probing a precision component" {...{fetchpriority:'high'}}/>
      <Hero3D/>
      <div className="hero-shade"/><div className="hero-grid"/>
      <div className="container hero-content">
        <div className="hero-eyebrow"><span/>CMM SPECIALISTS <i/> CHENNAI, INDIA</div>
        <h1>Precision that<br/> powers<br/> <em>performance.</em></h1>
        <p>On-site CMM repair, calibration and retrofits across India. Get your parts inspected at our centre in Padi, Chennai.</p>
        <div className="hero-actions">
          <Link to="/services" className="button button-primary">Our services <ArrowUpRight size={18}/></Link>
          <Link to="/request-quote" className="button button-outline-light">Request a Quote <ArrowUpRight size={18}/></Link>
        </div>
      </div>
      <div className="hero-bottom container">
        <span>3D METROLOGY SOLUTIONS &nbsp; / &nbsp; EST. 2014</span>
        <a href="#expertise">EXPLORE <ArrowDown size={16}/></a>
      </div>
    </section>
    <StatsStrip/>
    <section className="section service-section" id="expertise">
      <div className="container">
        <div className="section-heading">
          <div>
            <span className="eyebrow"><span/>CMM SERVICES</span>
            <h2>Keep your CMM performing.</h2>
          </div>
          <Link className="text-link" to="/services">All services <ArrowUpRight size={18}/></Link>
        </div>
        <div className="home-services">{featured.map(slug => {
          const item = services.find(s => s.slug === slug);
          if (!item) return null;
          return <Link className="service-card" key={slug} to={`/services/${slug}`}>
            <div className="service-card-image"><img src={item.image} alt={item.imageAlt} loading="lazy"/></div>
            <div className="service-card-content">
              <h3>{item.title}<ArrowUpRight size={21}/></h3>
              <p>{item.summary}</p>
            </div>
          </Link>;
        })}</div>
        <HomeLinks items={serviceLinks}/>
      </div>
    </section>
    <section className="section home-centre" id="inspection-centre">
      <div className="container home-split">
        <div className="home-split-image">
          <img src="/images/haviss/inspection-cmm.webp" alt="DCC bridge CMM in the Haviss inspection centre in Padi" loading="lazy"/>
          <span className="image-label"><MapPin size={15}/>PADI, CHENNAI</span>
        </div>
        <div>
          <span className="eyebrow"><span/>HAVISS INSPECTION CENTRE</span>
          <h2>Need a part inspected?</h2>
          <p>Send us your components, tooling, gauges or fixtures for first article and contract inspection. Receive a report with measured values and pass/fail results.</p>
          <dl className="spec-grid">
            <div><dt>Measuring range</dt><dd>{inspectionCentre.range}</dd></div>
            <div><dt>Accuracy</dt><dd>{inspectionCentre.accuracy}</dd></div>
            <div><dt>Software</dt><dd>{inspectionCentre.software}</dd></div>
            <div><dt>Probing</dt><dd>{inspectionCentre.probing}</dd></div>
          </dl>
          <Link to="/services/cmm-inspection" className="button button-outline">Inspection services <ArrowUpRight size={18}/></Link>
        </div>
      </div>
    </section>
    <BrandCarousel/>
    <Fixtures/>
    <section className="section training-home">
      <div className="container training-split">
        <div className="training-image">
          <img src="/images/haviss/training-joystick.webp" alt="CMM operator using the joystick to probe a machined block" loading="lazy"/>
        </div>
        <div>
          <span className="eyebrow"><span/>HANDS-ON CMM TRAINING</span>
          <h2>From probe setup to inspection report.</h2>
          <p>Practise alignment, programming and reporting on your own CMM or at our Chennai centre. We train individual operators and quality teams.</p>
          <Link to="/training" className="text-link">Explore CMM training <ArrowUpRight size={18}/></Link>
        </div>
      </div>
    </section>
    <FinalCTA/>
  </>;
}
