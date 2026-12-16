import { brands, brandServices, chennai, company, inspectionCentre, services, serviceSearchIntro } from './content';

/*
 * Rule-based chatbot knowledge base.
 *
 * Built from the same content that powers the website — no invented facts. The bot matches
 * the visitor's query against each intent's keywords; the intent with the highest overlap
 * wins. Factual answers come straight from src/data/content.ts, so updates there
 * automatically reach the chatbot.
 *
 * No network, no API key, no personal data leaves the device. Free + offline + secure.
 */

export type ChatLink = { label: string; to: string; external?: boolean };
export type ChatAnswer = { text: string; links?: ChatLink[]; suggestions?: string[] };
export type Intent = {
  id: string;
  /** Keywords/phrases triggering this intent — lower-case single or multi-word tokens. */
  keywords: string[];
  answer: ChatAnswer;
};

const CALL_LINK: ChatLink = { label: `Call ${company.phone}`, to: company.phoneHref, external: true };
const QUOTE_LINK: ChatLink = { label: 'Request a quote', to: '/request-quote' };
const CONTACT_LINK: ChatLink = { label: 'Contact page', to: '/contact' };
const BRANDS_LINK: ChatLink = { label: 'All CMM brands', to: '/cmm-brands' };

const DEFAULT_SUGGESTIONS = [
  'What services do you offer?',
  'Which CMM brands do you support?',
  'How can I contact Haviss?',
  'What is a CMM retrofit?',
];

/**
 * Always-visible quick-question strip shown above the chat input.
 * These are the questions most visitors genuinely need; one tap sends them
 * to the bot, so people don't have to type and don't stray off-topic.
 */
export const TOP_QUESTIONS: string[] = [
  'What services do you offer?',
  'Which CMM brands do you support?',
  'Phone number',
  'Where are you located?',
  'Request a quote',
  'What is a CMM?',
  'Do you provide on-site service?',
  'How often should a CMM be calibrated?',
  'What size parts can you inspect?',
  'CMM retrofit',
  'CMM calibration',
  'CMM AMC',
  'CMM training',
  'Used CMM — buy or sell',
  'How long does a retrofit take?',
  'Do you give warranty?',
];

/* ---------------- Service-derived intents ---------------- */
const serviceIntents: Intent[] = services.flatMap(service => {
  const keyword = service.keyword.toLowerCase();
  const slug = service.slug.replace(/-/g, ' ');
  const base = [keyword, slug, service.shortTitle.toLowerCase(), service.title.toLowerCase()];
  // A primary "what is / tell me about X" intent.
  const primary: Intent = {
    id: `service.${service.slug}`,
    keywords: Array.from(new Set([
      ...base,
      // common verb/noun variants
      ...(service.slug === 'cmm-retrofit' ? ['retrofit', 'retrofitting', 'upgrade machine', 'old cmm'] : []),
      ...(service.slug === 'cmm-software-upgrade' ? ['software', 'software upgrade', 'cmm manager', 'metrolog', 'metrolog x4', 'pc dmis', 'dmis'] : []),
      ...(service.slug === 'cmm-service' ? ['service', 'repair', 'breakdown', 'fault', 'not working', 'stopped', 'fix', 'preventive maintenance'] : []),
      ...(service.slug === 'cmm-calibration' ? ['calibration', 'calibrate', 'iso 10360', 'iso 10360-2', 'accuracy check', 'certificate'] : []),
      ...(service.slug === 'cmm-amc' ? ['amc', 'annual maintenance', 'maintenance contract', 'annual contract'] : []),
      ...(service.slug === 'cmm-relocation' ? ['relocation', 'move', 'shift', 'shifting', 'moving', 'installation'] : []),
      ...(service.slug === 'cmm-inspection' ? ['inspection', 'subcontract', 'contract inspection', 'first article', 'measure part', 'measurement services', 'part inspection'] : []),
    ])),
    answer: {
      text: `${service.overview}\n\n${serviceSearchIntro[service.slug] || ''}`.trim(),
      links: [
        { label: `Open the ${service.shortTitle} page`, to: `/services/${service.slug}` },
        QUOTE_LINK,
      ],
      suggestions: service.faqs.slice(0, 2).map(f => f.question),
    },
  };
  // One intent per FAQ — each question seeds the keywords directly.
  const faqIntents: Intent[] = service.faqs.map((faq, index) => {
    const questionWords = faq.question.toLowerCase().replace(/[?.,:;]/g, '').split(/\s+/).filter(w => w.length > 3);
    return {
      id: `faq.${service.slug}.${index}`,
      keywords: Array.from(new Set([...questionWords, keyword, slug])),
      answer: {
        text: faq.answer,
        links: [{ label: `More on ${service.shortTitle}`, to: `/services/${service.slug}` }],
        suggestions: ['Request a quote', 'Which brands do you support?'],
      },
    };
  });
  return [primary, ...faqIntents];
});

/* ---------------- Brand intents ---------------- */
const brandIntents: Intent[] = brands.map(brand => {
  const name = brand.name.toLowerCase();
  const slug = brand.slug.replace(/-/g, ' ');
  return {
    id: `brand.${brand.slug}`,
    keywords: [name, slug, `${name} cmm`, `${slug} cmm`],
    answer: {
      text: `Yes — Haviss supports ${brand.name} CMMs. ${brand.note} We work on manual and DCC machines, including ${brandServices.slice(0, 4).map(s => s.label.toLowerCase()).join(', ')} and more.`,
      links: [
        { label: `${brand.name} CMM services`, to: `/cmm-brands/${brand.slug}` },
        QUOTE_LINK,
      ],
      suggestions: ['Request a quote', 'How can I contact Haviss?'],
    },
  };
});

/* ---------------- Chennai FAQ intents ---------------- */
const chennaiFaqIntents: Intent[] = chennai.faqs.map((faq, index) => {
  const questionWords = faq.question.toLowerCase().replace(/[?.,:;]/g, '').split(/\s+/).filter(w => w.length > 3);
  return {
    id: `chennai.${index}`,
    keywords: Array.from(new Set([...questionWords, 'chennai', 'tamil nadu', 'local', 'nearby', 'on site', 'onsite'])),
    answer: {
      text: faq.answer,
      links: [{ label: 'CMM services in Chennai', to: '/cmm-services-chennai' }, CONTACT_LINK],
      suggestions: ['Request a quote', 'Call Haviss'],
    },
  };
});

/* ---------------- Hand-crafted intents ---------------- */
const inspectionAnswer = `Haviss runs its own CMM inspection centre in ${inspectionCentre.location}. ` +
  `The ${inspectionCentre.machine} has a measuring range of ${inspectionCentre.range} and an accuracy of ${inspectionCentre.accuracy}, ` +
  `with ${inspectionCentre.software} software and a ${inspectionCentre.probing}. Every part receives a certificate with pass/fail analysis.`;

const CORE: Intent[] = [
  {
    id: 'greeting',
    keywords: ['hi', 'hello', 'hey', 'hii', 'hiya', 'hola', 'good morning', 'good evening', 'good afternoon', 'namaste', 'vanakkam', 'start'],
    answer: {
      text: `Hi! I'm the Haviss assistant. I can answer questions about our CMM services, supported brands and how to reach us. What are you looking for?`,
      suggestions: DEFAULT_SUGGESTIONS,
    },
  },
  {
    id: 'about',
    keywords: ['about', 'who are you', 'haviss', 'company', 'who is haviss', 'about haviss', 'what do you do', 'what is haviss'],
    answer: {
      text: `Haviss 3D Metrology Solutions is a Chennai-based CMM specialist, founded in ${company.founded} and led by ${company.leader}. We provide complete coordinate metrology support — retrofit, software upgrade, service, ISO 10360-2 calibration, AMC, relocation, subcontract inspection, operator training and used CMM buy & sell — for all major CMM makes.`,
      links: [{ label: 'About Haviss', to: '/about' }, BRANDS_LINK],
      suggestions: ['What services do you offer?', 'Which CMM brands do you support?'],
    },
  },
  {
    id: 'services.list',
    keywords: ['services', 'service list', 'what services', 'what do you offer', 'offerings', 'solutions', 'help with', 'can you do', 'scope'],
    answer: {
      text: `Haviss covers the full CMM lifecycle:\n• ${services.map(s => s.title).join('\n• ')}\n\nAsk about any one of them for details.`,
      links: [{ label: 'All services', to: '/services' }, QUOTE_LINK],
      suggestions: ['CMM retrofit', 'CMM calibration', 'CMM AMC'],
    },
  },
  {
    id: 'brands.list',
    keywords: ['brands', 'brand list', 'which brands', 'all brands', 'manufacturers', 'makes', 'models', 'supported brands', 'cmm brands'],
    answer: {
      text: `Haviss supports every major CMM manufacturer — ${brands.map(b => b.name).join(', ')} — and other manual and DCC machines. Tell me your brand for specifics.`,
      links: [BRANDS_LINK, QUOTE_LINK],
      suggestions: ['Mitutoyo CMM', 'Zeiss CMM', 'Hexagon CMM'],
    },
  },
  {
    id: 'contact',
    keywords: ['contact', 'reach you', 'reach out', 'get in touch', 'talk to someone', 'speak to', 'how to contact', 'how do i contact', 'phone', 'phone number', 'call you', 'mobile', 'number'],
    answer: {
      text: `You can reach Haviss directly:\n• Phone: ${company.phone}\n• Email: ${company.email}\n• Registered office: ${company.registeredOffice}\n• Works & Inspection centre: ${company.works}`,
      links: [CALL_LINK, { label: `Email ${company.email}`, to: `mailto:${company.email}`, external: true }, CONTACT_LINK],
      suggestions: ['Request a quote', 'Where are you located?'],
    },
  },
  {
    id: 'email',
    keywords: ['email', 'email id', 'email address', 'mail', 'e-mail', 'write to you'],
    answer: {
      text: `Email Haviss at ${company.email}. For a detailed enquiry, the quote form reaches the same team.`,
      links: [{ label: `Email ${company.email}`, to: `mailto:${company.email}`, external: true }, QUOTE_LINK],
    },
  },
  {
    id: 'location',
    keywords: ['location', 'address', 'where are you', 'where is haviss', 'where located', 'directions', 'office', 'works', 'branch', 'chennai office', 'map'],
    answer: {
      text: `Haviss is based in Chennai, Tamil Nadu, India. We have three locations:\n• Registered office: ${company.registeredOffice}\n• Works & Inspection centre: ${company.works}\n• Thirumudivakkam: ${company.branch}`,
      links: [
        { label: 'Open registered office in Maps', to: company.mapsOffice, external: true },
        { label: 'Open works in Maps', to: company.mapsWorks, external: true },
        CONTACT_LINK,
      ],
      suggestions: ['Phone number', 'Request a quote'],
    },
  },
  {
    id: 'quote',
    keywords: ['quote', 'quotation', 'estimate', 'price', 'pricing', 'cost', 'how much', 'budget', 'rates', 'request quote'],
    answer: {
      text: `Share your machine make, model and the service you need, and Haviss will prepare a quotation. Final scope, price and schedule depend on the machine and your requirement.`,
      links: [QUOTE_LINK, CALL_LINK],
      suggestions: ['What services do you offer?', 'Which CMM brands do you support?'],
    },
  },
  {
    id: 'inspection.centre',
    keywords: ['inspection centre', 'inspection center', 'subcontract', 'measurement range', 'measuring range', 'our cmm', 'your cmm', 'in house cmm', 'own cmm', 'part size', 'how big', 'maximum size', 'biggest part'],
    answer: {
      text: inspectionAnswer,
      links: [{ label: 'CMM Inspection services', to: '/services/cmm-inspection' }, QUOTE_LINK],
      suggestions: ['What size parts can you inspect?', 'Request a quote'],
    },
  },
  {
    id: 'training',
    keywords: ['training', 'course', 'learn cmm', 'teach', 'operator training', 'train', 'cmm training', 'cad programming', 'programming course'],
    answer: {
      text: `Haviss runs complete CMM training — from fundamentals and probe calibration to alignment, CAD programming, report generation and maintenance. Training can be delivered on your CMM or at our inspection centre in Chennai, for individuals or company teams.`,
      links: [{ label: 'CMM Training', to: '/training' }, QUOTE_LINK],
      suggestions: ['Request a quote', 'Where are you located?'],
    },
  },
  {
    id: 'products.fixtures',
    keywords: ['fixtures', 'modular fixtures', 'clamping', 'clamping kit', 'base plate', 'm8 kit', 'stand off', 'standoff', 'fixture plate'],
    answer: {
      text: `Haviss designs and supplies modular CMM fixtures — base plates with M8 clamping kits, stand-offs, columns and clamps — for holding parts of any size, from small castings to full automotive body-sides. Supplied as components or complete kits.`,
      links: [{ label: 'Haviss CMM Fixtures', to: '/products/modular-fixtures' }, QUOTE_LINK],
    },
  },
  {
    id: 'products.used',
    keywords: ['used cmm', 'second hand', 'buy cmm', 'sell cmm', 'pre owned', 'pre-owned', 'refurbished'],
    answer: {
      text: `Haviss helps companies buy a checked used CMM — retrofitted, relocated and calibrated if required — or sell the one they no longer need. Share your make, model, measuring range, controller, software and photographs to get started.`,
      links: [{ label: 'Used CMM — Buy & Sell', to: '/products/used-cmm' }, QUOTE_LINK],
    },
  },
  {
    id: 'products.accessories',
    keywords: ['accessories', 'spares', 'spare parts', 'probe', 'probes', 'stylus', 'styli', 'probe head', 'renishaw', 'ph10', 'tp2', 'tp20', 'tp200', 'sp25', 'sp600'],
    answer: {
      text: `Haviss supplies CMM accessories and spares: Renishaw probe heads (PH10M, PH10T, PH10MQ, MH8, MH20i, MIH), touch-trigger and scanning probes (TP2, TP20, TP200, SP25, SP600, SP80), M2–M5 styli and extensions, reference spheres, scales, encoders, controllers, drives and more.`,
      links: [{ label: 'CMM Accessories & Spares', to: '/products/accessories' }, QUOTE_LINK],
    },
  },
  {
    id: 'industries',
    keywords: ['industry', 'industries', 'sectors', 'automotive', 'aerospace', 'tooling', 'medical', 'education', 'applications'],
    answer: {
      text: `CMM work supports many sectors: automotive, aerospace, precision manufacturing, tooling & dies, medical components and engineering education. Each requirement is assessed individually against the part geometry and tolerance needs.`,
      links: [{ label: 'Industries we support', to: '/industries' }],
      suggestions: ['What services do you offer?', 'Request a quote'],
    },
  },
  {
    id: 'hours',
    keywords: ['hours', 'open', 'opening hours', 'timing', 'timings', 'working hours', 'business hours', 'when open', 'closed', 'available'],
    answer: {
      text: `For current availability and site visits, please call ${company.phone}. The team confirms schedules individually for each service and inspection.`,
      links: [CALL_LINK, CONTACT_LINK],
    },
  },
  {
    id: 'bye',
    keywords: ['bye', 'goodbye', 'thanks', 'thank you', 'thank', 'thanx', 'cheers'],
    answer: {
      text: `Happy to help. For any follow-up, call ${company.phone} or send a quote request. You can reopen this chat anytime.`,
      links: [CALL_LINK, QUOTE_LINK],
    },
  },
  {
    id: 'what.is.cmm',
    keywords: ['what is cmm', 'what is a cmm', 'define cmm', 'explain cmm', 'coordinate measuring machine', 'cmm meaning', 'cmm full form', 'about cmm'],
    answer: {
      text: `A CMM — Coordinate Measuring Machine — is a precision instrument that measures the physical geometry of a part using a probe that touches (or scans) points on its surface. Haviss supports CMMs across their full lifecycle: retrofit, software upgrade, service, calibration, AMC, relocation, inspection, training and used CMM buy & sell.`,
      links: [{ label: 'All services', to: '/services' }, { label: 'CMM Training', to: '/training' }],
      suggestions: ['What services do you offer?', 'CMM training', 'Which CMM brands do you support?'],
    },
  },
  {
    id: 'onsite',
    keywords: ['on site', 'onsite', 'on-site', 'at my place', 'at our premises', 'at our factory', 'visit site', 'come to my', 'site visit', 'field service', 'premises', 'home service', 'factory visit'],
    answer: {
      text: `Yes. CMM service, calibration, AMC visits, retrofits and relocation are carried out at your premises. Share your location, machine make and model so we can plan the visit. Haviss covers Chennai, Tamil Nadu and the rest of India.`,
      links: [QUOTE_LINK, CALL_LINK],
      suggestions: ['Where are you located?', 'Request a quote'],
    },
  },
  {
    id: 'lead.time',
    keywords: ['how long', 'how much time', 'duration', 'lead time', 'leadtime', 'timeline', 'time required', 'take days', 'take weeks', 'how many days', 'turnaround', 'turn around', 'schedule'],
    answer: {
      text: `It depends on the service and the machine: a calibration visit is usually a day, a repair ranges from hours to a few days, a retrofit typically takes a few weeks including hardware procurement, and an AMC covers scheduled preventive visits across the year. Haviss confirms the schedule after assessing your machine and requirement.`,
      links: [QUOTE_LINK, CALL_LINK],
      suggestions: ['Request a quote', 'Do you provide on-site service?'],
    },
  },
  {
    id: 'warranty',
    keywords: ['warranty', 'guarantee', 'warrantee', 'warrenty', 'cover parts', 'parts warranty', 'after service support'],
    answer: {
      text: `Warranty terms depend on the service and the parts supplied — retrofits, software and spare parts carry their own cover, which we confirm in writing with the proposal. Share your requirement and we will include the applicable terms in the quotation.`,
      links: [QUOTE_LINK, CALL_LINK],
      suggestions: ['Request a quote', 'Call Haviss'],
    },
  },
  {
    id: 'book.inspection',
    keywords: ['book inspection', 'book an inspection', 'schedule inspection', 'arrange inspection', 'send part for inspection', 'inspection enquiry', 'inspection request'],
    answer: {
      text: `Share the drawing (with revision), CAD data where available, quantity, material, the features to be checked and your preferred report format. Haviss confirms set-up, schedule and cost based on your part.`,
      links: [{ label: 'CMM Inspection services', to: '/services/cmm-inspection' }, QUOTE_LINK],
      suggestions: ['What size parts can you inspect?', 'Request a quote'],
    },
  },
  {
    id: 'languages',
    keywords: ['language', 'languages', 'tamil', 'hindi', 'english', 'speak tamil', 'speak hindi', 'regional'],
    answer: {
      text: `The Haviss team speaks English and Tamil, with Hindi also available for site work and training. Call ${company.phone} or email us in the language you prefer.`,
      links: [CALL_LINK, CONTACT_LINK],
    },
  },
  {
    id: 'founder',
    keywords: ['founder', 'owner', 'leader', 'director', 'sathish', 'sathish kumar', 'who runs', 'ceo'],
    answer: {
      text: `Haviss 3D Metrology Solutions is led by ${company.leader}, since ${company.founded}. The team specialises in coordinate metrology for manual and DCC CMMs of every major make.`,
      links: [{ label: 'About Haviss', to: '/about' }, CONTACT_LINK],
    },
  },
];

export const INTENTS: Intent[] = [...CORE, ...serviceIntents, ...brandIntents, ...chennaiFaqIntents];

export const FALLBACK: ChatAnswer = {
  text: `I don't have a confident answer for that yet. The Haviss team can help directly — call ${company.phone}, or share your requirement through the quote form and we will come back to you.`,
  links: [CALL_LINK, QUOTE_LINK, CONTACT_LINK],
  suggestions: DEFAULT_SUGGESTIONS,
};

export const WELCOME: ChatAnswer = {
  text: `Hi — I'm the Haviss assistant. I can answer questions about our CMM services, supported brands, our inspection centre and how to reach us. What would you like to know?`,
  suggestions: DEFAULT_SUGGESTIONS,
};

/* ---------------- Intent matching ---------------- */
function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\s&+\-]/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Returns the best-matching intent, or null if nothing clears the threshold. */
export function matchIntent(query: string): Intent | null {
  const normalized = normalize(query);
  if (!normalized) return null;
  const queryTokens = new Set(normalized.split(' '));
  let best: { intent: Intent; score: number } | null = null;
  for (const intent of INTENTS) {
    let score = 0;
    for (const keyword of intent.keywords) {
      const key = normalize(keyword);
      if (!key) continue;
      // Multi-word phrases are stronger signals; whole-word matches beat partial.
      if (key.includes(' ')) {
        if (normalized.includes(key)) score += 5;
      } else if (queryTokens.has(key)) {
        score += 3;
      } else if (normalized.includes(key) && key.length >= 4) {
        score += 1;
      }
    }
    if (score > 0 && (!best || score > best.score)) best = { intent, score };
  }
  return best && best.score >= 3 ? best.intent : null;
}

export function answerFor(query: string): ChatAnswer {
  const intent = matchIntent(query);
  return intent ? intent.answer : FALLBACK;
}
