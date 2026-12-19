import { useState, type ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Check, ChevronDown, ChevronRight, Phone, Mail, MapPin, Target, Settings2, Ruler, ScanLine, Wrench, Cpu, GraduationCap, Car, Plane, Cog, HeartPulse, Box, BookOpen, FileCheck2, ShieldCheck, Crosshair, Plus, Truck, Repeat2 } from 'lucide-react';
import {serviceSearchIntro,  industries, productCategories, resources, brands, brandServices, serviceExtras, inspectionCentre, fixtureAdvantages, fixtureFeatures, fixtureBasePlates, fixtureKit, fixtureGallery, accessoryGroups, chennai, type Service, type Product, type Figure } from '../data/content';
import { useSiteContent } from '../lib/content-context';
import EnquiryForm from '../components/EnquiryForm';
import BrandGallery from '../components/BrandGallery';
import HeroImageViewer from '../components/HeroImageViewer';
import { heroPhotoFor, photosFor } from '../data/brand-photos';
import './inner-pages.css';

const serviceIcons = [Settings2, Cpu, Wrench, Ruler, ShieldCheck, Truck, ScanLine, GraduationCap, Repeat2];
const industryIcons = [Car, Plane, Cog, Wrench, HeartPulse, GraduationCap];
const quoteLink = (service?: string, product?: string) => `/request-quote?${new URLSearchParams({ ...(service ? { service } : {}), ...(product ? { product } : {}) })}`;

function Breadcrumb({ current, parent }: { current: string; parent?: { title: string; path: string } }) {
  return <nav className="breadcrumb inner-breadcrumb" aria-label="Breadcrumb"><Link to="/">Home</Link><ChevronRight size={13}/>{parent && <><Link to={parent.path}>{parent.title}</Link><ChevronRight size={13}/></>}<span aria-current="page">{current}</span></nav>;
}

function PageHero({ eyebrow, title, description, current, image, imageAlt, parent, children, gizmo = true, variant }: { gizmo?: boolean; variant?: 'service' | 'contact'; eyebrow: string; title: string; description?: string; current: string; image?: string; imageAlt?: string; parent?: {title: string; path: string}; children?: ReactNode }) {
  return <section className={`page-hero inner-hero ${image ? 'inner-hero-image' : ''} ${variant ? 'inner-hero-' + variant : ''}`}>
    {image && <img className="inner-hero-photo" src={image} alt={imageAlt || ''} {...{fetchpriority:'high'}}/>}
    <div className="inner-hero-overlay"/>
    <div className="container inner-hero-content"><Breadcrumb current={current} parent={parent}/><p className="eyebrow"><span/>{eyebrow}</p><h1>{title}</h1>{description && <p className="inner-hero-description">{description}</p>}{children && <div className="inner-hero-actions">{children}</div>}</div>
    {image && <HeroImageViewer src={image} alt={imageAlt || ''}/>}
    {gizmo && <div className="hero-gizmo" aria-hidden="true"><div className="gizmo-stage">{['front','back','right','left','top','bottom'].map(face=><span key={face} className={`gizmo-face gizmo-${face}`}/>)}<span className="gizmo-scan"/><span className="gizmo-axis gizmo-x"><b>X</b></span><span className="gizmo-axis gizmo-y"><b>Z</b></span><span className="gizmo-axis gizmo-z"><b>Y</b></span><span className="gizmo-probe"/></div></div>}
  </section>;
}

function Gallery({ items, layout = 'pair' }: { items: Figure[]; layout?: 'pair' | 'grid' }) {
  if (layout === 'grid') return <div className="photo-gallery">{items.map((f, i) => <figure key={f.src} className={i === 0 ? 'big' : i === 5 ? 'wide' : ''}><img src={f.src} alt={f.alt} loading="lazy"/>{f.caption && <figcaption>{f.caption}</figcaption>}</figure>)}</div>;
  return <div className="figure-pair">{items.map(f => <figure key={f.src}><img src={f.src} alt={f.alt} loading="lazy"/>{f.caption && <figcaption>{f.caption}</figcaption>}</figure>)}</div>;
}

function ListColumns({ groups }: { groups: { title: string; items: string[] }[] }) {
  return <div className="list-columns">{groups.map(group => <article key={group.title}><h3>{group.title}</h3><ul>{group.items.map(item => <li key={item}><Check size={15}/>{item}</li>)}</ul></article>)}</div>;
}

function SectionHeading({ eyebrow, title, description }: { eyebrow?: string; title: string; description?: string }) {
  return <div className="section-heading inner-section-heading">{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h2>{title}</h2>{description && <p>{description}</p>}</div>;
}

function ContactBanner({ title = 'Let’s discuss your measurement challenge.', description = 'Tell us about your equipment, your component or your next inspection requirement.', service }: { title?: string; description?: string; service?: string }) {
  const { company } = useSiteContent();
  return <section className="inner-cta"><div className="container inner-cta-content"><div><p className="eyebrow">A CONVERSATION IS A GOOD START</p><h2>{title}</h2><p>{description}</p></div><div className="inner-cta-actions"><Link className="button button-primary" to={quoteLink(service)}>Request a Quote <ArrowUpRight size={17}/></Link><a className="inner-call" href={company.phoneHref}><Phone size={17}/> {company.phone}</a></div></div></section>;
}

export function About() {
  const { company } = useSiteContent();
  return <>
    <PageHero current="About Us" eyebrow="ABOUT HAVISS 3D METROLOGY SOLUTIONS" title="Serving all your coordinate measuring machine needs." description="A Chennai-based CMM specialist providing retrofit, software, service, calibration, inspection, training and accessories since 2014." image="/images/haviss/inspection-cmm-desk.webp" imageAlt="Haviss CMM inspection centre with granite table, jog box and workstation"/>
    <section className="section"><div className="container about-story"><div><p className="eyebrow">OUR STORY</p><h2>Engineering confidence.<br/>Since 2014.</h2><div className="foundation-mark"><span>2014</span><small>ESTABLISHED IN CHENNAI</small></div></div><div className="prose"><p className="lead">Haviss 3D Metrology provides a complete solution for coordinate measuring machine (CMM) users.</p><p>That includes CMM retrofits with new hardware — controller, scale system, probe head and probe — CMM software upgrades, calibration, CMM service, annual maintenance contracts, CMM relocation, subcontract inspection, CMM training, used CMM buying and selling, and the supply of CMM accessories and our own modular fixtures.</p><p>Our approach to CMM users is to create a trouble-free working atmosphere and to maintain and enhance the performance of your coordinate measuring machine. We are committed to supplying quality service that fully conforms to the needs and expectations of our customers.</p></div></div></section>
    <section className="section inner-soft"><div className="container"><SectionHeading eyebrow="SCOPE OF SERVICES" title="One partner for the whole life of your CMM."/><ListColumns groups={[{title:'Machine services',items:['CMM retrofit — manual & DCC','CMM software upgrade','CMM service & repair','CMM calibration — ISO 10360-2','CMM annual maintenance contract','CMM relocation']},{title:'Inspection & training',items:['CMM subcontract inspection','First article inspection','Tooling, gauge & fixture certification','CMM training for operators and engineers']},{title:'Products',items:['Used CMM — buy & sell','Haviss modular CMM fixtures','Renishaw probe heads & probes','CMM styli, extensions & spare parts']}]}/></div></section>
    <section className="section"><div className="container inner-split"><div className="leadership-block"><div className="leadership-monogram" aria-hidden="true" data-initials="HS"><span>+</span></div><p className="eyebrow">LEADERSHIP</p><h2>{company.leader}</h2><p>Founder · Haviss 3D Metrology Solutions</p></div><div><p className="eyebrow">A DIRECT TECHNICAL CONVERSATION</p><h2>Focused on the work your machine needs to do.</h2><div className="prose"><p>Haviss is led by H. Sathish Kumar. The company’s approach is rooted in understanding customer requirements and finding practical ways to maintain and enhance CMM performance — whether that means a retrofit, a calibration, a repair or training your team.</p><p>Our registered office is in Manali New Town, Chennai, and our works and CMM inspection centre are in Padi, Chennai.</p></div><Link to="/contact" className="text-link">Get in touch <ArrowUpRight size={18}/></Link></div></div></section>
    <ContactBanner/>
  </>;
}

export function Services() {
  const { services } = useSiteContent();
  const cards = [...services.map(s => ({ key: s.slug, to: `/services/${s.slug}`, number: s.number, title: s.title, summary: s.summary, image: s.image, imageAlt: s.imageAlt })), ...serviceExtras.map(e => ({ key: e.to, to: e.to, number: e.number, title: e.title, summary: e.summary, image: e.image, imageAlt: e.imageAlt }))];
  return <><PageHero current="Services" eyebrow="SCOPE OF SERVICES" title="Complete CMM services. Every make." description="Retrofit, software upgrade, service, calibration, AMC, relocation, subcontract inspection and training for manual and DCC coordinate measuring machines." image="/images/cmm-probe.webp" imageAlt="CMM probing a precision component"/>
    <section className="section"><div className="container"><SectionHeading eyebrow="OUR CAPABILITIES" title="Precision solutions for your CMM lifecycle." description="Explore a focused service or talk to us about a requirement that brings several together — for example a retrofit with relocation, calibration and training."/><div className="service-directory">{cards.map((card, index) => { const Icon = serviceIcons[index] || Crosshair; return <Link to={card.to} className="service-directory-card" key={card.key}><div className="service-directory-image"><img src={card.image} alt={card.imageAlt} loading="lazy"/><span>{card.number}</span></div><div className="service-directory-body"><Icon size={24}/><h3>{card.title}</h3><p>{card.summary}</p><span className="text-link">Explore <ArrowUpRight size={18}/></span></div></Link>; })}</div></div></section>
    <section className="section inner-soft"><div className="container"><SectionHeading eyebrow="CMM BRANDS" title="Services for every CMM brand." description="Choose your machine’s brand to see retrofit, service, calibration, AMC, software upgrade, relocation and used CMM options."/><BrandChips/></div></section>
    <section className="section"><div className="container inner-split"><div><p className="eyebrow">NOT SURE WHERE TO START?</p><h2>Tell us what your machine is telling you.</h2></div><div className="prose"><p>Based in Chennai? See our <Link to="/cmm-services-chennai">CMM services in Chennai</Link>. A fault, a new component or an ageing control system can be the starting point. Share your machine make and model, current configuration and the issue or outcome you have in mind.</p><Link className="button button-primary" to="/request-quote">Discuss your requirement <ArrowUpRight size={17}/></Link></div></div></section><ContactBanner/>
  </>;
}

function BrandChips({ label = 'CMM SERVICES' }: { label?: string }) {
  return <div className="brand-chips">{brands.map(b => <Link key={b.slug} to={`/cmm-brands/${b.slug}`}><span>{b.name}<small>{label}</small></span><ArrowUpRight size={17}/></Link>)}</div>;
}

function ServiceSpecs({ specs }: { specs: NonNullable<Service['specs']> }) {
  return <div className="service-specs" id="service-specs">
    <dl className="container">
      {specs.map((spec, index) => {
        const Icon = [Ruler, Target, FileCheck2, ShieldCheck][index] || Check;
        return <div key={spec.label}>
          <dt><Icon size={18} aria-hidden="true"/>{spec.label}</dt>
          <dd>{spec.value}</dd>
        </div>;
      })}
    </dl>
  </div>;
}

function ServiceFocus({ service, figure }: { service: Service; figure?: Figure }) {
  if (service.slug === 'cmm-retrofit') return <div className="technical-system"><div className="technical-system-center"><Crosshair size={38}/><strong>Your existing CMM</strong><span>ASSESS · RETROFIT · CALIBRATE</span></div><div className="technical-system-nodes">{['New controller', 'Scales & reader heads', 'Probe head & probe', 'Software & computer'].map((text, index) => <div key={text}><span>0{index + 1}</span>{text}</div>)}</div><p>The granite table and bridge are retained; the electronics and software are renewed.</p></div>;
  if (figure) return <figure className={`service-figure service-figure-${service.slug}`}>
    <img src={figure.src} alt={figure.alt} loading="lazy"/>
    {figure.caption && <figcaption>{figure.caption}</figcaption>}
  </figure>;
  if (service.slug === 'cmm-calibration' || service.slug === 'cmm-inspection') return null;
  if (service.slug === 'cmm-service') return <div className="diagnostic-panel"><p className="eyebrow">FROM SYMPTOM TO SOLUTION</p>{['Record the fault and machine history', 'Diagnose the root cause', 'Repair or replace the faulty parts', 'Check, qualify and calibrate if required'].map((text, index) => <div key={text}><span>0{index + 1}</span><h3>{text}</h3>{index < 3 && <ChevronDown size={18}/>}</div>)}</div>;
  if (service.slug === 'cmm-relocation') return <div className="diagnostic-panel"><p className="eyebrow">A PLANNED CMM MOVE</p>{['Survey the machine and both sites', 'Secure axes, bearings and probing', 'Shift, position and level the CMM', 'Verify and calibrate before use'].map((text, index) => <div key={text}><span>0{index + 1}</span><h3>{text}</h3>{index < 3 && <ChevronDown size={18}/>}</div>)}</div>;
  if (service.slug === 'cmm-software-upgrade') return <div className="compatibility-panel"><p className="eyebrow">PLAN THE COMPLETE TRANSITION</p><h3>Hardware → software → people</h3>{[['Machine interface', 'Controller and probing compatibility'], ['Inspection routines', 'Conversion and revalidation'], ['CAD & reporting', 'CAD import, CAD teach and graphical reports'], ['Operators', 'Hands-on software training']].map(([a,b]) => <div key={a}><strong>{a}</strong><span>{b}</span></div>)}</div>;
  return <div className="amc-panel"><p className="eyebrow">WHAT AN AMC CAN COVER</p><h3>Define your maintenance agreement.</h3>{['Preventive maintenance visits', 'Breakdown support', 'Annual ISO 10360-2 calibration', 'Service report after each visit', 'Parts coverage as agreed'].map(item => <div key={item}><span>{item}</span><Check size={18}/></div>)}<p>Coverage and visit frequency are confirmed in the individual agreement.</p></div>;
}

export function ServiceDetail() {
  const { slug } = useParams();
  const { services, company } = useSiteContent();
  const service = services.find(item => item.slug === slug);
  if (!service) return <NotFound/>;
  const galleryTitle: Record<string, string> = { 'cmm-software-upgrade': 'The software we install.', 'cmm-retrofit': 'What a retrofit renews.' };
  const isRepair = service.slug === 'cmm-service';
  const hasSpecs = Boolean(service.specs?.length);
  const overviewPhoto = hasSpecs ? service.gallery?.find(photo => photo.src !== service.image) : undefined;
  const gallery = service.gallery?.filter(photo => photo !== overviewPhoto && (!hasSpecs || photo.src !== service.image));
  return <>
    <PageHero variant="service" gizmo={false} current={service.shortTitle} parent={{title:'Services',path:'/services'}}
      eyebrow={service.eyebrow} title={service.headline} description={service.summary} image={service.image} imageAlt={service.imageAlt}>
      <Link className="button button-primary" to={quoteLink(service.enquiryService)}>Request a quote <ArrowUpRight size={17}/></Link>
      {isRepair
        ? <a className="button inner-button-light" href={company.phoneHref}><Phone size={17}/>Call for repair</a>
        : <a className="button inner-button-light" href={hasSpecs ? '#service-specs' : '#service-scope'}>
            {hasSpecs ? 'View specs' : 'View scope'} <ChevronDown size={17}/>
          </a>}
    </PageHero>
    {service.specs && hasSpecs && <ServiceSpecs specs={service.specs}/>}
    <section className="section">
      <div className="container service-overview">
        <div>
          <p className="eyebrow">HAVISS · CHENNAI, INDIA</p>
          <h2>{service.title}</h2>
          <div className="prose"><p>{service.overview}</p></div>
          <ul className="benefit-list">{service.benefits.map(item => <li key={item}><Check size={17}/><span>{item}</span></li>)}</ul>
        </div>
        <ServiceFocus service={service} figure={overviewPhoto}/>
      </div>
    </section>
    <section className={`section inner-soft scope-section scope-${service.slug}`} id="service-scope"><div className="container"><SectionHeading eyebrow="SCOPE OF SUPPORT" title={`What our ${service.keyword} covers.`}/><div className="scope-grid">{service.scope.map((scope,index) => <article key={scope.title}><span className="scope-number">0{index + 1}</span><h3>{scope.title}</h3><p>{scope.description}</p></article>)}</div></div></section>
    {gallery && gallery.length > 0 && <section className="section"><div className="container"><SectionHeading eyebrow="FROM OUR WORK" title={galleryTitle[service.slug] || 'From our work.'}/><Gallery items={gallery}/></div></section>}
    {service.lists && <section className="section inner-soft"><div className="container"><SectionHeading eyebrow={service.slug === 'cmm-retrofit' ? 'MACHINES WE RETROFIT' : 'SOFTWARE OPTIONS'} title={service.slug === 'cmm-retrofit' ? 'Manual and DCC CMM retrofits.' : 'CMM Manager and Metrolog X4.'}/><ListColumns groups={service.lists}/></div></section>}
    <section className="section">
      <div className="container inner-split applications-split">
        <div>
          <p className="eyebrow">TYPICAL REQUIREMENTS</p>
          <h2>Where this service can help</h2>
          {serviceSearchIntro[service.slug] && <div className="prose"><p>{serviceSearchIntro[service.slug]}</p></div>}
          {isRepair && <a className="text-link" href={company.phoneHref}><Phone size={17}/> {company.phone}</a>}
        </div>
        <div>
          <ul className="application-list">
            {service.applications.map((application,index) => <li key={application}><span>0{index+1}</span>{application}</li>)}
          </ul>
          <p className="small-note">The final scope is based on your equipment, component and confirmed requirements.</p>
        </div>
      </div>
    </section>
    <section className="section inner-soft"><div className="container"><SectionHeading eyebrow={`${service.keyword.toUpperCase()} BY BRAND`} title={`${service.keyword} for all CMM brands.`}/><BrandChips label={service.keyword.toUpperCase()}/></div></section>
    <section className="section"><div className="container faq-layout"><SectionHeading eyebrow="COMMON QUESTIONS" title="A little more clarity."/><div className="faq-list">{service.faqs.map(faq => <details key={faq.question}><summary>{faq.question}<Plus size={18}/></summary><p>{faq.answer}</p></details>)}</div></div></section>
    <section className="section inner-soft"><div className="container"><SectionHeading eyebrow="CONNECTED CAPABILITIES" title="Support beyond a single service."/><div className="related-grid">{services.filter(item => item.slug !== service.slug).slice(0,3).map(item => <Link to={`/services/${item.slug}`} key={item.slug}><span>{item.number}</span><h3>{item.title}</h3><p>{item.summary}</p><ArrowUpRight size={22}/></Link>)}</div></div></section>
    <ContactBanner title={`Let’s discuss your ${service.keyword} requirement.`} service={service.enquiryService}/>
  </>;
}

export function Brands() {
  return <><PageHero current="CMM Brands" eyebrow="ALL MAKES · MANUAL & DCC" title="CMM services for every brand." description="Retrofit, service, calibration, AMC, software upgrade, relocation and used CMM buy & sell for Mitutoyo, Zeiss, Hexagon, Brown & Sharpe, DEA, Leitz, LK, Wenzel, Coord3, Tesa, Accurate, GMT and Sheffield." image="/images/cmm-machine.webp" imageAlt="Bridge-type coordinate measuring machine"/>
    <section className="section"><div className="container"><SectionHeading eyebrow="CHOOSE YOUR CMM BRAND" title="Find services for your machine."/><BrandChips/><p className="brand-note">Brand names are trademarks of their respective owners and are used only to identify the machines we work on. Haviss 3D Metrology Solutions is an independent CMM service provider and is not affiliated with, or authorised by, these manufacturers.</p></div></section>
    <section className="section inner-soft"><div className="container"><SectionHeading eyebrow="SERVICES FOR EVERY BRAND" title="What we do for your CMM."/><div className="related-grid">{brandServices.map((item, index) => <Link to={item.to} key={item.label}><span>{String(index + 1).padStart(2, '0')}</span><h3>{item.label}</h3><p>{item.summary}</p><ArrowUpRight size={22}/></Link>)}</div></div></section>
    <ContactBanner title="Don’t see your CMM brand?" description="We work on many other manual and DCC machines too. Share the make, model and controller details."/></>;
}

export function BrandDetail() {
  const { slug } = useParams();
  const brand = brands.find(item => item.slug === slug);
  if (!brand) return <NotFound/>;
  const n = brand.name;
  // Prefer a real Haviss service photograph of this brand's CMM when we have
  // one; otherwise keep whatever hero image content.ts already provides.
  const own = heroPhotoFor(brand.slug);
  const heroImage = own?.src ?? brand.image;
  const heroAlt = own ? `${n} CMM — Haviss service photograph` : (brand.imageAlt ?? `Ruby-tipped CMM probe stylus touching a machined part`);
  return <><PageHero current={`${n} CMM`} parent={{title:'CMM Brands',path:'/cmm-brands'}} eyebrow={`${n.toUpperCase()} CMM · CHENNAI, INDIA`} title={`${n} CMM retrofit, service & calibration.`} description={`Complete support for ${n} coordinate measuring machines — retrofit, service, ISO 10360-2 calibration, AMC, software upgrade, relocation and used ${n} CMM buy & sell.`} gizmo={!heroImage} image={heroImage ?? '/images/cmm-probe.webp'} imageAlt={heroAlt}><Link className="button button-primary" to={quoteLink('Other Enquiry', `${n} CMM`)}>Request a quote <ArrowUpRight size={17}/></Link><a className="button inner-button-light" href="tel:+919962474959">Call +91 99624 74959 <Phone size={16}/></a></PageHero>
    <section className="section"><div className="container inner-split"><div><p className="eyebrow">{n.toUpperCase()} CMM SPECIALISTS</p><h2>Your {n} CMM, kept accurate and productive.</h2></div><div className="prose"><p className="lead">Haviss 3D Metrology Solutions supports {n} CMM users in Chennai and across India. {brand.note}</p><p>Whether your {n} CMM needs a breakdown repair, its annual calibration, a new controller and software, or a safe move to a new plant, our team can help. We work on manual and DCC machines, and can also help you buy or sell a used {n} CMM.</p></div></div></section>
    <section className="section inner-soft"><div className="container"><SectionHeading eyebrow={`${n.toUpperCase()} CMM SERVICES`} title={`Everything your ${n} CMM needs.`}/><div className="brand-service-list">{brandServices.map(item => <article key={item.label}><h2>{n} {item.label}</h2><p>{item.text(n)}</p><Link to={item.to} className="text-link">More on {item.label} <ArrowUpRight size={16}/></Link></article>)}<article><h2>{n} CMM Training</h2><p>Operator training on your {n} CMM — probe calibration, alignment, measurement, CAD programming and report generation.</p><Link to="/training" className="text-link">More on CMM Training <ArrowUpRight size={16}/></Link></article></div><p className="brand-note">{n} is a trademark of its respective owner and is used here only to identify compatible machines. Haviss is an independent CMM service provider and is not affiliated with, or authorised by, {n}.</p></div></section>
    {photosFor(brand.slug).length > 0 && <section className="section"><div className="container"><SectionHeading eyebrow={`${n.toUpperCase()} CMMs WE HAVE WORKED ON`} title={`${n} CMM photographs.`} description={`Photographs from ${n} CMM service, retrofit, calibration and inspection work by Haviss.`}/><BrandGallery brand={n} photos={photosFor(brand.slug)}/></div></section>}
    <section className="section"><div className="container"><SectionHeading eyebrow="OTHER CMM BRANDS" title="We also support."/><div className="brand-chips">{brands.filter(b => b.slug !== brand.slug).map(b => <Link key={b.slug} to={`/cmm-brands/${b.slug}`}><span>{b.name}<small>CMM SERVICES</small></span><ArrowUpRight size={17}/></Link>)}</div></div></section>
    <ContactBanner title={`Let’s discuss your ${n} CMM.`} description="Share the model, controller, software and the issue or upgrade you have in mind." service="Other Enquiry"/></>;
}

function ProductCard({ product }: { product: Product }) {
  return <article className="equipment-card"><Link to={`/products?item=${encodeURIComponent(product.slug)}`}><div className="equipment-card-image">{product.image_url ? <img src={product.image_url} alt={`${product.manufacturer} ${product.model} coordinate measuring equipment`} loading="lazy"/> : <div className="equipment-photo-pending"><Box size={42}/><span>Equipment photograph to be confirmed</span></div>}</div><div className="equipment-card-body"><p className="eyebrow">{product.manufacturer || 'EQUIPMENT DETAILS'}</p><h3>{product.name}</h3><dl><div><dt>Model</dt><dd>{product.model || 'Confirm with Haviss'}</dd></div><div><dt>Type</dt><dd>{product.machine_type || 'Confirm with Haviss'}</dd></div><div><dt>Condition</dt><dd>{product.condition || 'Confirm with Haviss'}</dd></div><div><dt>Availability</dt><dd>{product.availability || 'Enquire for availability'}</dd></div></dl><span className="text-link">View equipment <ArrowUpRight size={17}/></span></div></Link></article>;
}

function Availability({ service = 'Used CMM Purchase' }: { service?: string }) {
  const { loading, error } = useSiteContent();
  return <div className="availability-panel"><div className="availability-icon"><Box size={32}/></div><div><p className="eyebrow">EQUIPMENT AVAILABILITY</p><h3>{loading ? 'Loading current equipment…' : 'Contact us for current availability.'}</h3><p role={error ? 'status' : undefined}>{error || 'Machine selection, specifications, condition and availability are confirmed individually. Share what you need and we’ll start with the right questions.'}</p></div><Link className="button button-primary" to={quoteLink(service)}>Enquire now <ArrowUpRight size={17}/></Link></div>;
}

export function Products() {
  const { products } = useSiteContent();
  const [search] = useSearchParams();
  if (search.has('item')) return <ProductDetail slugOverride={search.get('item') || ''}/>;
  return <><PageHero current="Machines & Products" eyebrow="EQUIPMENT & MEASUREMENT SOLUTIONS" title="CMMs, fixtures, probes and spares." description="Used CMM buy & sell, Haviss modular CMM fixtures, Renishaw probe heads and probes, styli and CMM spare parts." image="/images/cmm-machine.webp" imageAlt="Coordinate measuring machine with a large precision measuring table"/>
    <section className="section"><div className="container"><SectionHeading eyebrow="EXPLORE THE RANGE" title="The right equipment starts with your requirement."/><div className="product-category-grid">{productCategories.map(category => <Link className="product-category-card" key={category.slug} to={`/products/${category.slug}`}><div><img src={category.image} alt={category.imageAlt} loading="lazy"/><span className="category-arrow"><ArrowUpRight size={23}/></span></div><p className="eyebrow">{category.slug === 'consultation' ? 'TECHNICAL GUIDANCE' : category.slug === 'modular-fixtures' ? 'HAVISS PRODUCT' : 'CMM EQUIPMENT'}</p><h3>{category.title}</h3><p>{category.description}</p></Link>)}</div></div></section>
    <section className="section inner-soft"><div className="container"><SectionHeading eyebrow="CURRENT EQUIPMENT" title="Let’s find the right fit."/>{products.length ? <div className="equipment-grid">{products.map(product => <ProductCard key={product.id} product={product}/>)}</div> : <Availability/>}</div></section><ContactBanner/>
  </>;
}

export function ProductCategory() {
  const { slug } = useParams();
  const { products } = useSiteContent();
  const category = productCategories.find(item => item.slug === slug);
  if (!category) return <NotFound/>;
  const matching = products.filter(product => product.category === category.slug);
  const considerations: Record<string, { title: string; description: string }[]> = {
    'used-cmm': [{title:'Buying a used CMM',description:'Tell us your part sizes, tolerances and budget. We help you find a suitable machine and check its condition and configuration.'},{title:'Selling your CMM',description:'Share the make, model, measuring range, controller, software and photographs. We help connect your machine with a buyer.'},{title:'Retrofit before use',description:'An older machine with a sound structure can be fitted with a new controller, scales, probing and software.'},{title:'Relocate & calibrate',description:'We dismantle, shift, re-install, level and calibrate the machine at its new location.'}],
    'modular-fixtures': fixtureFeatures,
    'accessories': [{title:'Probe heads',description:'Renishaw PH10M, PH10T, PH10MQ, MH8, MH20i and MIH probe heads.'},{title:'Probes',description:'Renishaw TP2, TP20 and TP200 touch-trigger probes and SP25, SP600 and SP80 scanning probes.'},{title:'Styli & extensions',description:'M2, M3, M4 and M5 thread styli, stylus extensions, probe extensions and reference spheres.'},{title:'Spare parts',description:'Scales, encoders, controllers, drives, servo amplifiers, power supplies, motors, probe cables and granite tables.'}],
    'consultation': [{title:'Your components',description:'Start with representative drawings, sizes, materials and geometric features.'},{title:'Your workflow',description:'Discuss throughput, operator experience, software and reporting requirements.'},{title:'Your environment',description:'Review installation space, foundation, air supply and temperature.'},{title:'Retrofit, used or new',description:'Compare the cost and benefit of retrofitting, buying used or buying new.'}],
  };
  const headings: Record<string, string> = { 'used-cmm': 'Buy and sell used CMMs with confidence.', 'modular-fixtures': 'Features and advantages.', 'accessories': 'CMM accessories and spares we supply.', 'consultation': 'Look beyond a single specification.' };
  return <><PageHero current={category.title} parent={{title:'Products',path:'/products'}} eyebrow={category.title.toUpperCase()} title={category.subtitle} description={category.description} image={category.image} imageAlt={category.imageAlt}><Link className="button button-primary" to={quoteLink(category.service)}>Request a quote <ArrowUpRight size={17}/></Link>{slug === 'used-cmm' && <Link className="button inner-button-light" to={quoteLink('Used CMM Sale')}>Sell your CMM <ArrowRight size={17}/></Link>}</PageHero>
    {slug === 'modular-fixtures' && <section className="section"><div className="container"><SectionHeading eyebrow="THE HAVISS MODULAR FIXTURING SYSTEM" title="Increase your machine’s performance with Haviss CMM fixtures." description="Quick, easy to use and flexible enough to hold all regular and irregular shaped parts — from small castings to complete automotive body-in-white structures."/><ul className="advantage-list">{fixtureAdvantages.map(a => <li key={a}><Check size={15}/>{a}</li>)}<li><Check size={15}/>And many more advantages</li></ul><Gallery items={fixtureGallery} layout="grid"/></div></section>}
    <section className={`section ${slug === 'modular-fixtures' ? 'inner-soft' : ''}`}><div className="container"><SectionHeading eyebrow={slug === 'modular-fixtures' ? 'FEATURES AND ADVANTAGES' : 'A PRACTICAL APPROACH'} title={headings[category.slug]}/><div className="scope-grid">{considerations[category.slug].map((item,index) => <article key={item.title}><span className="scope-number">0{index+1}</span><h3>{item.title}</h3><p>{item.description}</p></article>)}</div></div></section>
    {slug === 'modular-fixtures' && <section className="section"><div className="container"><SectionHeading eyebrow="M8 CMM CLAMPING KITS" title="Base plates and clamping accessories." description="A comprehensive kit for holding steel, aluminium and other non-ferrous parts. Each kit includes a base plate with M8 threaded holes and clamping accessories. Custom plate sizes are available on request."/><div className="tables-split"><div><h3>Base plate sizes</h3><div className="data-table-wrap"><table className="data-table"><thead><tr><th>Part no.</th><th>Size (mm)</th></tr></thead><tbody>{fixtureBasePlates.map(row => <tr key={row.part}><td>{row.part}</td><td>{row.size}</td></tr>)}</tbody></table></div><figure className="kit-figure"><img src="/images/haviss/fixture-kit-range.webp" alt="Haviss fixture base plates and clamping kit in a wooden case" loading="lazy"/></figure></div><div><h3>Clamping accessories in the kit</h3><div className="data-table-wrap"><table className="data-table"><thead><tr><th>Part no.</th><th>Description</th><th>Qty</th></tr></thead><tbody>{fixtureKit.map(row => <tr key={row.part + row.description}><td>{row.part}</td><td>{row.description}</td><td>{row.qty}</td></tr>)}</tbody></table></div></div></div></div></section>}
    {slug === 'accessories' && <section className="section inner-soft"><div className="container"><SectionHeading eyebrow="PRODUCT RANGE" title="Probe heads, probes, styli and CMM spares." description="Tell us your CMM make, probe head and part numbers — we will confirm compatibility and availability."/><ListColumns groups={accessoryGroups}/></div></section>}
    {(matching.length > 0 || slug === 'used-cmm') && <section className={`section ${slug === 'accessories' ? '' : 'inner-soft'}`}><div className="container">{matching.length ? <><SectionHeading eyebrow="EQUIPMENT LISTINGS" title="Current equipment."/><div className="equipment-grid">{matching.map(product => <ProductCard product={product} key={product.id}/>)}</div></> : <Availability service={category.service}/>}</div></section>}
    {slug === 'used-cmm' && <section className="section"><div className="container"><SectionHeading eyebrow="USED CMM BY BRAND" title="Buying or selling a used CMM?" description="We help buyers and sellers of used Mitutoyo, Zeiss, Hexagon, Brown & Sharpe, DEA, Leitz, LK, Wenzel, Coord3, Tesa, Accurate, GMT and Sheffield CMMs."/><BrandChips label="USED CMM"/><div className="inner-split" style={{marginTop: 60}}><div><p className="eyebrow">BEFORE YOU BUY</p><h2>Ask the questions that matter.</h2></div><div className="prose"><p>Working range is only part of the decision. Consider the machine’s configuration, its documentation, the installation environment and the support your team will need.</p><Link to="/resources/choosing-a-used-cmm" className="text-link">Read the used CMM buying guide <ArrowRight size={18}/></Link></div></div></div></section>}
    <ContactBanner service={category.service}/></>;
}

export function ProductDetail({slugOverride}: {slugOverride?: string} = {}) {
  const { slug: pathSlug } = useParams();
  const slug = slugOverride ?? pathSlug;
  const { products, loading, error } = useSiteContent();
  const product = products.find(item => item.slug === slug);
  if (loading) return <section className="section"><div className="container"><p role="status">Loading equipment details…</p></div></section>;
  if (!product) return <><PageHero current="Equipment" parent={{title:'Products',path:'/products'}} eyebrow="CURRENT EQUIPMENT" title="Let’s confirm your equipment requirement." description={error || 'This equipment listing is not currently published. Contact Haviss for current availability or explore the product categories.'}/><section className="section"><div className="container"><Availability/><Link to="/products" className="text-link">Back to products <ArrowRight size={17}/></Link></div></section></>;
  return <><PageHero current={product.name} parent={{title:'Products',path:'/products'}} eyebrow={product.manufacturer || 'CMM EQUIPMENT'} title={product.name} description={product.description}/><section className="section"><div className="container product-detail-layout"><div><div className="product-detail-photo">{product.image_url ? <img src={product.image_url} alt={`${product.manufacturer} ${product.model} equipment`}/> : <Box size={70}/>}</div><p className="small-note">Configuration, condition and availability are subject to confirmation by Haviss.</p></div><div><p className="eyebrow">EQUIPMENT DETAILS</p><h2>{product.model || product.name}</h2><dl className="specification-list">{Object.entries({Manufacturer:product.manufacturer,Model:product.model,'Machine type':product.machine_type,Condition:product.condition,Availability:product.availability,...product.specifications}).map(([key,value]) => <div key={key}><dt>{key}</dt><dd>{value || 'Confirm with Haviss'}</dd></div>)}</dl><a href="#equipment-enquiry" className="button button-primary">Enquire about this equipment <ArrowUpRight size={17}/></a></div></div></section><section className="section inner-soft" id="equipment-enquiry"><div className="container enquiry-page-layout"><div><p className="eyebrow">PRODUCT ENQUIRY</p><h2>Make this equipment part of the conversation.</h2><p>Selected equipment: <strong>{product.name}</strong>. Tell us about your application and installation requirements.</p></div><EnquiryForm service={product.category === 'modular-fixtures' ? 'Modular Fixtures' : 'Used CMM Purchase'} product={`${product.name} (${product.model || product.slug})`}/></div></section></>;
}

export function Training() {
  const { trainingTopics, trainingDescription } = useSiteContent();
  return <><PageHero current="CMM Training" eyebrow="CMM TRAINING · CHENNAI" title="Develop the skills behind precision." description="Complete training for CMM users — from CMM fundamentals and probe calibration to alignment, CAD programming, report generation and maintenance." image="/images/haviss/training-joystick.webp" imageAlt="CMM operator using the joystick to probe a machined block"><a href="#training-enquiry" className="button button-primary">Enquire about training <ArrowUpRight size={17}/></a></PageHero>
    <section className="section"><div className="container inner-split"><div><p className="eyebrow">FROM FUNDAMENTALS TO PRACTICE</p><h2>Understand the machine.<br/>Think through the measurement.</h2></div><div className="prose"><p>{trainingDescription}</p><p>Our CMM training course covers CMM operator training and CMM programming, and can be delivered on your own CMM or at our inspection centre in Chennai — for individuals or company teams from across India. Contact us to discuss your team, current experience and learning objectives.</p></div></div></section>
    <section className="section inner-soft"><div className="container"><SectionHeading eyebrow="WHO SHOULD ATTEND" title="For the people behind the inspection."/><div className="inner-value-grid"><article><ScanLine/><h3>CMM operators</h3><p>Build or refresh the fundamentals of machine setup, alignment, measurement and reporting.</p></article><article><FileCheck2/><h3>Quality & manufacturing teams</h3><p>Connect drawing requirements and GD&T concepts with a practical inspection workflow.</p></article><article><GraduationCap/><h3>Students & new practitioners</h3><p>Develop an introduction to dimensional metrology and coordinate measuring machines.</p></article></div></div></section>
    <section className="section"><div className="container training-curriculum"><div><p className="eyebrow">TOPICS COVERED</p><h2>A structured foundation.<br/>Useful technical skills.</h2><p>Topics are discussed against your learning needs and the equipment or software involved.</p><Link className="text-link" to="/contact">Talk about your training needs <ArrowUpRight size={17}/></Link></div><ol className="curriculum-list">{trainingTopics.map((topic,index) => <li key={topic}><span>{String(index+1).padStart(2,'0')}</span>{topic}</li>)}</ol></div></section>
    <section className="training-objectives"><div className="container"><p className="eyebrow">PRACTICAL LEARNING OBJECTIVES</p><h2>More confidence at the machine.</h2><div>{['Prepare a considered measurement setup', 'Perform probe qualification and part alignment', 'Interpret drawing and GD&T requirements', 'Measure features and review inspection reports', 'Apply sensible CMM care and working practices'].map((objective,index) => <article key={objective}><span>0{index+1}</span><h3>{objective}</h3></article>)}</div></div></section>
    <section className="section" id="training-enquiry"><div className="container enquiry-page-layout"><div><p className="eyebrow">TRAINING ENQUIRY</p><h2>Build a programme around your learning needs.</h2><p>Tell us whether you are enquiring for yourself or your company, your current experience, and the topics or equipment you want to focus on.</p><div className="enquiry-note"><BookOpen size={22}/><p>Fees, duration, venue and schedules are agreed after discussing your requirement.</p></div></div><EnquiryForm service="CMM Training"/></div></section>
  </>;
}

export function Industries() {
  return <><PageHero current="Industries" eyebrow="APPLICATIONS OF COORDINATE METROLOGY" title="Different components. A shared need for confidence." description="Dimensional measurement supports a wide range of engineering tasks. Explore how CMM capabilities relate to the work you do." image="/images/cmm-probe.webp" imageAlt="Precision dimensional inspection of an engineering component"/>
    <section className="section"><div className="container"><SectionHeading eyebrow="MEASUREMENT IN CONTEXT" title="A practical fit for your application." description="These are relevant metrology applications, rather than a claim of customers, approvals or sector-specific certifications. Each requirement is assessed individually."/><div className="industries-detail-grid">{industries.map((industry,index) => {const Icon=industryIcons[index];return <article key={industry.slug} id={industry.slug}><div className="industry-detail-top"><Icon size={30}/><span>0{index+1}</span></div><h2>{industry.name}</h2><p>{industry.description}</p><ul>{industry.applications.map(item => <li key={item}><Check size={16}/>{item}</li>)}</ul><Link to={quoteLink('Other Enquiry',industry.name+' application')} className="text-link">Discuss your application <ArrowUpRight size={17}/></Link></article>;})}</div></div></section><ContactBanner title="Start with your part. We’ll discuss the measurement."/>
  </>;
}

export function Resources() {
  const [active,setActive] = useState('All');
  const categories=['All',...resources.map(resource=>resource.category)];
  const shown=active==='All'?resources:resources.filter(resource=>resource.category===active);
  return <><PageHero current="Resources" eyebrow="PRACTICAL METROLOGY NOTES" title="Useful knowledge. Better conversations." description="Clear starting points for equipment decisions, inspection enquiries and the care of your coordinate measuring machine."/>
    <section className="section"><div className="container"><div className="resource-filter" role="group" aria-label="Filter resources">{categories.map(category=><button key={category} className={active===category?'active':''} onClick={()=>setActive(category)} aria-pressed={active===category}>{category==='All'?'All resources':category.toLowerCase()}</button>)}</div><div className="resource-grid">{shown.map((resource,index)=><Link to={`/resources/${resource.slug}`} className="resource-card" key={resource.slug}><div className={`resource-art resource-art-${resources.indexOf(resource)+1}`}><div aria-hidden="true">{resources.indexOf(resource)===0?<Settings2/>:resources.indexOf(resource)===1?<FileCheck2/>:<Box/>}</div><span>HAVISS / TECHNICAL NOTES</span><b>{String(resources.indexOf(resource)+1).padStart(2,'0')}</b></div><div className="resource-card-body"><div className="resource-meta"><span>{resource.category}</span><span>{resource.readTime}</span></div><h2>{resource.title}</h2><p>{resource.summary}</p><span className="text-link">Read the guide <ArrowUpRight size={17}/></span></div></Link>)}</div></div></section><ContactBanner title="Have a question specific to your machine?" description="General guidance is a starting point. Share your configuration and requirement for a technical discussion."/></>;
}

export function ResourceDetail() {
  const {slug}=useParams();
  const resource=resources.find(item=>item.slug===slug);
  if(!resource)return <NotFound/>;
  return <><PageHero current="Technical guide" parent={{title:'Resources',path:'/resources'}} eyebrow={`${resource.category} · ${resource.readTime.toUpperCase()}`} title={resource.title} description={resource.summary}/><section className="section"><div className="container article-layout"><aside><p className="eyebrow">IN THIS GUIDE</p><nav aria-label="Article contents">{resource.sections.map((section,index)=><a href={`#section-${index+1}`} key={section.heading}>{section.heading}</a>)}</nav><Link to="/request-quote" className="button button-primary">Discuss your requirement <ArrowUpRight size={16}/></Link></aside><article className="article-content">{resource.sections.map((section,index)=><section key={section.heading} id={`section-${index+1}`}><span className="article-section-number">0{index+1}</span><h2>{section.heading}</h2>{section.body.map(paragraph=><p key={paragraph}>{paragraph}</p>)}{section.list&&<ul>{section.list.map(item=><li key={item}>{item}</li>)}</ul>}</section>)}<div className="article-note"><BookOpen size={20}/><p>This guide provides general preparation advice. Machine compatibility, measurement capability and the final scope require individual review by Haviss.</p></div></article></div></section><ContactBanner/></>;
}

export function Contact() {
  const {company}=useSiteContent();
  return <>
    <PageHero variant="contact" gizmo={false} current="Contact Us" eyebrow="CHENNAI, INDIA" title="Contact Haviss">
      <a className="button button-primary" href="#contact-enquiry">Enquire online <ChevronDown size={17}/></a>
      <Link className="button inner-button-light" to="/request-quote">Request a quote <ArrowUpRight size={17}/></Link>
    </PageHero>
    <section className="section contact-locations"><div className="container"><div className={company.email?"contact-direct-grid":"contact-direct-grid contact-direct-single"}><a href={company.phoneHref}><Phone size={24}/><span>CALL OUR TEAM</span><strong>{company.phone}</strong><ArrowUpRight size={20}/></a>{company.email&&<a href={`mailto:${company.email}`}><Mail size={24}/><span>EMAIL YOUR REQUIREMENT</span><strong>{company.email}</strong><ArrowUpRight size={20}/></a>}</div><div className="address-grid"><article><div><MapPin size={23}/><span>01 / REGISTERED OFFICE</span></div><h2>Manali New Town</h2><address>{company.registeredOffice}</address><a href={company.mapsOffice} target="_blank" rel="noopener noreferrer" className="text-link">Open directions <ArrowUpRight size={17}/></a></article><article><div><MapPin size={23}/><span>02 / WORKS</span></div><h2>Padi, Chennai</h2><address>{company.works}</address><a href={company.mapsWorks} target="_blank" rel="noopener noreferrer" className="text-link">Open directions <ArrowUpRight size={17}/></a></article><article><div><MapPin size={23}/><span>03 / THIRUMUDIVAKKAM</span></div><h2>Thirumudivakkam, Chennai</h2><address>{company.branch}</address><a href={company.mapsBranch} target="_blank" rel="noopener noreferrer" className="text-link">Open directions <ArrowUpRight size={17}/></a></article></div></div></section>
    <section className="section inner-soft" id="contact-enquiry">
      <div className="container enquiry-page-layout">
        <div>
          <p className="eyebrow">SEND AN ENQUIRY</p>
          <h2>How can we help?</h2>
          <p>Tell us about your equipment, the part you need measured or the training you’re looking for.</p>
          <Link className="text-link" to="/cmm-services-chennai">CMM services in Chennai <ArrowRight size={17}/></Link>
          <div className="enquiry-note"><FileCheck2 size={22}/><p>For inspection enquiries, include the drawing revision, relevant dimensions and the report you need.</p></div>
        </div>
        <EnquiryForm compact/>
      </div>
    </section>
  </>;
}

export function RequestQuote() {
  const [params]=useSearchParams();
  const {company}=useSiteContent();
  return <section className="quote-page inner-soft">
    <div className="container quote-layout">
      <header className="quote-heading">
        <Breadcrumb current="Request a Quote"/>
        <h1>Request a quote</h1>
        <p>Tell us which machine, part or training you need help with.</p>
      </header>
      <div id="quote-form">
        <EnquiryForm service={params.get('service')||undefined} product={params.get('product')||undefined}/>
      </div>
      <aside className="quote-aside">
        <h2>What to include</h2>
        <ul className="quote-steps">
          <li><Wrench size={20}/><div><h3>Service or repair</h3><p>Include the machine make, model and any alarm messages.</p></div></li>
          <li><Ruler size={20}/><div><h3>Part inspection</h3><p>Share the part dimensions, tolerances and report requirements.</p></div></li>
          <li><GraduationCap size={20}/><div><h3>Training</h3><p>Tell us how many people need training and their experience with CMMs.</p></div></li>
        </ul>
        <div className="quote-direct">
          <span>Prefer to speak directly?</span>
          <a href={company.phoneHref}><Phone size={18}/>{company.phone}</a>
          {company.email && <a href={`mailto:${company.email}`}><Mail size={18}/>{company.email}</a>}
        </div>
      </aside>
    </div>
  </section>;
}

export function Privacy() {
  const {company}=useSiteContent();
  return <><PageHero current="Privacy Policy" eyebrow="YOUR INFORMATION" title="Privacy & enquiry information." description="How information submitted through this website is used to handle your business enquiry."/><section className="section"><div className="container legal-content"><p className="small-note">Website privacy notice · Haviss 3D Metrology Solutions</p><h2>Information you choose to provide</h2><p>When you contact Haviss, you may provide your name, company, email address, phone number, location, equipment details and a description of your requirement. If you upload a file, the enquiry includes that attachment. Please share only information needed for the enquiry and only files you are authorized to provide.</p><h2>How enquiry information is used</h2><p>Information is used to review your requirement, contact you about the enquiry, prepare a proposed scope and maintain the related business record. An enquiry is not consent to unrelated marketing.</p><h2>Storage and authorized access</h2><p>Where online submission is enabled, enquiry records and attachments are held through the website’s configured database and storage services. Access to enquiry records and private attachments is restricted to authorized staff. Service providers supporting hosting, data storage, security and email delivery may process information for these purposes.</p><h2>Security and retention</h2><p>Access controls and upload restrictions help protect submitted information. No internet service can guarantee absolute security. Information should be retained only for the enquiry, related business requirements and any applicable record-keeping obligations. Contact Haviss to discuss the handling or removal of your information.</p><h2>Cookies and browser storage</h2><p>Staff authentication uses browser storage to maintain an authenticated session. The website does not include advertising trackers by default. When enabled, the anti-spam service may process technical information to help identify automated submissions.</p><h2>External links</h2><p>Links to maps, email applications and other services take you to providers with their own privacy practices. Review those providers’ notices when using their services.</p><h2>Contact and requests</h2><p>For questions about an enquiry record, corrections or deletion requests, {company.email&&<>email <a href={`mailto:${company.email}`}>{company.email}</a> or </>}call <a href={company.phoneHref}>{company.phone}</a>. We may need to confirm your identity before acting on a request.</p><address>{company.name}<br/>{company.registeredOffice}</address></div></section></>;
}

export function NotFound() {
  return <section className="section not-found"><div className="container"><p className="eyebrow">404 / PAGE NOT FOUND</p><h1>Let’s get you back<br/>to the right coordinate.</h1><p>This page could not be found. Explore our CMM solutions or contact the Haviss team.</p><div><Link className="button button-primary" to="/">Back to home <ArrowRight size={17}/></Link><Link className="button button-outline" to="/services">Explore services</Link></div></div></section>;
}

export function ChennaiServices() {
  const { company, services } = useSiteContent();
  return <><PageHero current="CMM Services in Chennai" eyebrow="CHENNAI · TAMIL NADU · INDIA" title="CMM services in Chennai." description="CMM retrofit, service, ISO 10360-2 calibration, AMC, software upgrade, relocation, subcontract inspection and training — from Haviss 3D Metrology Solutions, Manali New Town and Padi, Chennai." image="/images/haviss/inspection-cmm-desk.webp" imageAlt="Haviss CMM inspection centre in Padi, Chennai"><Link className="button button-primary" to={quoteLink()}>Request a quote <ArrowUpRight size={17}/></Link><a className="button inner-button-light" href={company.phoneHref}>Call {company.phone} <Phone size={16}/></a></PageHero>
    <section className="section"><div className="container inner-split"><div><p className="eyebrow">YOUR LOCAL CMM SPECIALIST</p><h2>Coordinate measuring machine experts, based in Chennai since 2014.</h2></div><div className="prose"><p className="lead">Haviss 3D Metrology Solutions is a Chennai CMM company serving all your coordinate measuring machine needs.</p><p>From our registered office in Manali New Town and our works and CMM inspection centre in Padi, we support manufacturers across Chennai and Tamil Nadu with CMM retrofit, CMM service and repair, CMM calibration to ISO 10360-2, CMM annual maintenance contracts, CMM software upgrades, CMM relocation, subcontract CMM inspection and CMM training — for Mitutoyo, Zeiss, Hexagon, Brown & Sharpe, DEA, Leitz, LK, Wenzel, Coord3, Tesa, Accurate, GMT and Sheffield machines.</p><p>Need CMM repair in Chennai, or looking for a used CMM in Chennai? We handle breakdowns on all makes, help companies buy and sell used CMMs, and supply Haviss modular CMM fixtures, Renishaw probe heads and probes, styli and CMM spare parts.</p></div></div></section>
    <section className="section inner-soft"><div className="container"><SectionHeading eyebrow="CMM SERVICES IN CHENNAI" title="What we do for Chennai manufacturers."/><div className="brand-service-list">{services.map(sv => <article key={sv.slug}><h2>{sv.keyword} in Chennai</h2><p>{sv.summary}</p><Link to={`/services/${sv.slug}`} className="text-link">More on {sv.title} <ArrowUpRight size={16}/></Link></article>)}<article><h2>CMM Training in Chennai</h2><p>Complete training for CMM users — fundamentals, probe calibration, alignment, CAD programming, report generation and maintenance — on your CMM or at our centre.</p><Link to="/training" className="text-link">More on CMM Training <ArrowUpRight size={16}/></Link></article></div></div></section>
    <section className="section"><div className="container home-split"><div className="home-split-image"><img src="/images/haviss/inspection-cmm.webp" alt="DCC bridge CMM at the Haviss inspection centre in Padi, Chennai" loading="lazy"/><span className="image-label"><MapPin size={14}/>PADI, CHENNAI 600050</span></div><div><p className="eyebrow">CMM INSPECTION CENTRE IN CHENNAI</p><h2>Subcontract CMM inspection in Padi, Chennai.</h2><p>First article inspection, layout inspection, capability studies and certification of tooling, gauges and fixtures — with a certificate and pass/fail analysis for every part.</p><dl className="spec-grid"><div><dt>Measuring range</dt><dd>{inspectionCentre.range}</dd></div><div><dt>Accuracy</dt><dd>{inspectionCentre.accuracy}</dd></div><div><dt>Software</dt><dd>{inspectionCentre.software}</dd></div><div><dt>Probing</dt><dd>{inspectionCentre.probing}</dd></div></dl><Link to="/services/cmm-inspection" className="button button-primary">CMM inspection services <ArrowUpRight size={17}/></Link></div></div></section>
    <section className="section inner-soft"><div className="container"><SectionHeading eyebrow="AREAS WE SERVE" title="On-site CMM support across Chennai’s industrial belt." description="Service, calibration, AMC visits, retrofits and relocations are carried out at your plant. Customers elsewhere in Tamil Nadu and India are welcome to contact us."/><ul className="advantage-list">{chennai.areas.map(area => <li key={area}><MapPin size={14}/>{area}</li>)}</ul><div className="address-grid"><article><div><MapPin size={23}/><span>01 / REGISTERED OFFICE</span></div><h2>Manali New Town</h2><address>{company.registeredOffice}</address><a href={company.mapsOffice} target="_blank" rel="noopener noreferrer" className="text-link">Open in Google Maps <ArrowUpRight size={17}/></a></article><article><div><MapPin size={23}/><span>02 / WORKS & INSPECTION CENTRE</span></div><h2>Padi, Chennai</h2><address>{company.works}</address><a href={company.mapsWorks} target="_blank" rel="noopener noreferrer" className="text-link">Open in Google Maps <ArrowUpRight size={17}/></a></article><article><div><MapPin size={23}/><span>03 / THIRUMUDIVAKKAM</span></div><h2>Thirumudivakkam, Chennai</h2><address>{company.branch}</address><a href={company.mapsBranch} target="_blank" rel="noopener noreferrer" className="text-link">Open in Google Maps <ArrowUpRight size={17}/></a></article></div></div></section>
    <section className="section"><div className="container"><SectionHeading eyebrow="CMM BRANDS WE SERVICE IN CHENNAI" title="Every make. Manual and DCC."/><BrandChips/></div></section>
    <section className="section inner-soft"><div className="container faq-layout"><SectionHeading eyebrow="CHENNAI CMM QUESTIONS" title="Frequently asked."/><div className="faq-list">{chennai.faqs.map(faq => <details key={faq.question}><summary>{faq.question}<Plus size={18}/></summary><p>{faq.answer}</p></details>)}</div></div></section>
    <ContactBanner title="Need CMM support in Chennai?" description={`Call ${company.phone}${company.email ? ` or email ${company.email}` : ''} with your machine make, model and requirement.`}/></>;
}
