import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowUpRight, ArrowRight, Phone, Mail, MapPin, Menu, X, ChevronDown, Crosshair, ArrowUp, Sun, Moon } from 'lucide-react';
import { useScrollState } from '../lib/motion';
import { scrollToTop } from '../lib/experience';
import { useSiteContent } from '../lib/content-context';
import { useTheme } from '../lib/theme';
import { brands } from '../data/content';

/** Lazy so the knowledge base + portal don't bloat initial paint. */
const ChatBot = lazy(() => import('./ChatBot'));

export function ThemeToggle() {
  const { resolved, toggle } = useTheme();
  const label = resolved === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
  return (
    <button type="button" className="theme-toggle" onClick={toggle} aria-label={label} title={label}>
      {resolved === 'dark' ? <Sun size={18} strokeWidth={1.75}/> : <Moon size={18} strokeWidth={1.75}/>}
    </button>
  );
}

export function Logo({ light = false }: {light?: boolean}) {
  return <Link to="/" className={`brand ${light ? 'brand-light' : ''}`}><span className="brand-badge"><strong>HAVISS</strong><small>3D METROLOGY SOLUTIONS</small></span></Link>;
}

export function Header() {
 const [open, setOpen] = useState(false);
 const [servicesOpen, setServicesOpen] = useState(false);
 const {pathname} = useLocation();
 const {company, services} = useSiteContent();
 const [scrolled, setScrolled] = useState(false);
 const [showTop, setShowTop] = useState(false);
 useScrollState(useCallback(state => {
   setScrolled(state.scrolled); setShowTop(state.showTop);
 }, []));
 useEffect(() => {setOpen(false); setServicesOpen(false);}, [pathname]);
 useEffect(() => {
   const onKey = (event: KeyboardEvent) => {if (event.key === 'Escape') {setOpen(false);setServicesOpen(false);}};
   document.addEventListener('keydown',onKey);
   return () => document.removeEventListener('keydown',onKey);
 },[]);
 return <><a className="skip-link" href="#main">Skip to content</a><div className="topbar"><div className="container"><span>SERVING ALL YOUR COORDINATE MEASURING MACHINE NEEDS</span><div><a href={company.phoneHref}><Phone size={12}/>{company.phone}</a>{company.email && <a href={`mailto:${company.email}`}><Mail size={12}/>{company.email}</a>}</div></div></div><header className={scrolled?'header is-scrolled':'header'}><div className="container header-inner"><Logo/><nav id="main-navigation" data-lenis-prevent onClick={(event)=>{if ((event.target as HTMLElement).closest("a")) setOpen(false)}} className={open?'main-nav nav-open':'main-nav'} aria-label="Main navigation"><NavLink to="/" end>Home</NavLink><NavLink to="/about">About us</NavLink><div className="nav-group"><div className="nav-group-label"><NavLink to="/services">Services</NavLink><button className="nav-toggle" aria-label="Show services" aria-expanded={servicesOpen} onClick={()=>setServicesOpen(!servicesOpen)}><ChevronDown size={12}/></button></div>{servicesOpen&&<div className="nav-dropdown">{services.map(service=><Link key={service.slug} to={`/services/${service.slug}`}>{service.shortTitle}<ArrowUpRight size={14}/></Link>)}<Link to="/training">CMM Training<ArrowUpRight size={14}/></Link></div>}</div><NavLink to="/products">Products</NavLink><NavLink to="/products/modular-fixtures">CMM Fixtures</NavLink><NavLink to="/cmm-brands">Brands</NavLink><NavLink to="/training">Training</NavLink><NavLink to="/contact">Contact</NavLink></nav><ThemeToggle/><Link to="/request-quote" className="button button-primary header-quote">Request a Quote <ArrowUpRight size={17}/></Link><button className="mobile-menu" onClick={()=>setOpen(!open)} aria-controls="main-navigation" aria-expanded={open}><span>{open?'Close':'Menu'}</span>{open?<X/>:<Menu/>}</button></div></header><button type="button" className={showTop?'back-to-top is-visible':'back-to-top'} onClick={()=>scrollToTop(true)} aria-label="Back to top" aria-hidden={!showTop} tabIndex={showTop?0:-1}><ArrowUp size={18}/></button></>;
}

export function FinalCTA() {const {company}=useSiteContent();return <section className="final-cta"><div className="container cta-inner"><div><span className="eyebrow light"><span/>LET’S TALK PRECISION</span><h2>Let’s solve your next<br/>measurement challenge.</h2><p>From a single inspection to a complete CMM retrofit, call us or send your requirement — we will find the right solution for your machine.</p></div><div className="cta-actions"><Link to="/request-quote" className="button button-white">Request a Quote <ArrowUpRight size={19}/></Link><a className="cta-phone" href={company.phoneHref}><Phone size={16}/>{company.phone} <ArrowUpRight size={16}/></a></div></div></section>}

export function Footer() {const {company,services}=useSiteContent();return <><footer className="footer"><div className="container"><div className="footer-main"><div className="footer-intro"><Logo light/><p>{company.tagline}.<br/>Complete coordinate metrology solutions from Chennai since 2014.</p><a className="footer-location" href={company.mapsWorks} target="_blank" rel="noreferrer"><MapPin size={15}/>Chennai, Tamil Nadu, India <ArrowUpRight size={14}/></a></div><div><h3>CMM services</h3>{services.map(s=><Link key={s.slug} to={`/services/${s.slug}`}>{s.shortTitle}</Link>)}<Link to="/training">CMM Training</Link></div><div><h3>Products & more</h3><Link to="/products/used-cmm">Used CMM buy & sell</Link><Link to="/products/modular-fixtures">CMM modular fixtures</Link><Link to="/products/accessories">Probes, styli & spares</Link><Link to="/cmm-services-chennai">CMM services in Chennai</Link><Link to="/cmm-brands">CMM brands</Link><Link to="/about">About us</Link><Link to="/industries">Industries</Link><Link to="/resources">Knowledge centre</Link></div><div className="footer-contact"><h3>Get in touch</h3><a href={company.phoneHref} className="footer-number">{company.phone}</a>{company.email && <a href={`mailto:${company.email}`}>{company.email}</a>}<h4>REGISTERED OFFICE</h4><address>{company.registeredOffice}</address><h4>WORKS & INSPECTION CENTRE</h4><address>{company.works}</address><h4>THIRUMUDIVAKKAM</h4><address>{company.branch}</address></div></div><div className="footer-brands"><h3>CMM brands we support</h3><div>{brands.map(b=><Link key={b.slug} to={`/cmm-brands/${b.slug}`}>{b.name} CMM</Link>)}</div><p>Brand names are trademarks of their respective owners and are used only to identify the machines we work on. Haviss is an independent service provider.</p></div><div className="footer-bottom"><span>© {new Date().getFullYear()} HAVISS 3D Metrology Solutions. All rights reserved.</span><div><Link to="/privacy">Privacy policy</Link><Link to="/image-credits">Image credits</Link><span>ENGINEERED FOR PRECISION <Crosshair size={13}/></span></div></div></div></footer><div className="mobile-contact"><a href={company.phoneHref}><Phone size={17}/>Call Haviss</a><Link to="/request-quote">Request a Quote <ArrowRight size={17}/></Link></div>{import.meta.env.VITE_ENABLE_WHATSAPP==='true'&&<a className="whatsapp" href={`https://wa.me/${company.phone.replace(/\D/g,'')}?text=Hello%20Haviss%2C%20I%20would%20like%20to%20discuss%20a%20CMM%20requirement.`} aria-label="Enquire on WhatsApp" target="_blank" rel="noreferrer">WhatsApp <ArrowUpRight size={16}/></a>}<Suspense fallback={null}><ChatBot/></Suspense></>}
