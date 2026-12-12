import { useEffect, useState, useRef } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '../firebase';
import profile from '../assets/rajib.jpeg';

/* ─── EMAILJS KEYS ────────────────────────────────────────── */
const EMAILJS_SERVICE_ID  = "service_pbi0pzj";
const EMAILJS_TEMPLATE_ID = "template_02sbq9j";
const EMAILJS_PUBLIC_KEY  = "XolU40ZK41ykpS0ms";

/* ─── ICONS (inline SVG, no deps) ─────────────────────────── */
const P = {
  server:   <><rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01M11 7.5h6M11 16.5h6"/></>,
  shield:   <><path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6l8-3z"/><path d="M9 12l2 2 4-4"/></>,
  wrench:   <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4 2.5-2.5z"/>,
  code:     <><path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/></>,
  globe:    <><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z"/></>,
  book:     <><path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2V5z"/><path d="M4 20a2 2 0 0 0 2 2h13v-4"/></>,
  cloud:    <path d="M7 18h10a4 4 0 0 0 .6-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 18z"/>,
  wallet:   <><rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M16 15h2M6 6l9-3 1 3"/></>,
  chat:     <path d="M4 5h16v11H9l-5 4V5z"/>,
  bell:     <><path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4l2-2z"/><path d="M10 21h4"/></>,
  database: <><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></>,
  target:   <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></>,
  pin:      <><path d="M12 21s-7-6.2-7-12a7 7 0 1 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/></>,
  briefcase:<><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/></>,
  rocket:   <><path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2M9 15l-3-3c1-4 4.5-8 12-9 0 7.5-5 11-9 12z"/><circle cx="14.5" cy="9.5" r="1.5"/></>,
  mail:     <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></>,
  arrow:    <path d="M7 17L17 7M8 7h9v9"/>,
  lock:     <><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></>,
  download: <path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>,
  terminal: <><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M13 15h4"/></>,
  up:       <path d="M12 19V5M5 12l7-7 7 7"/>,
};
function Icon({ name, size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {P[name]}
    </svg>
  );
}

/* ─── SPOTLIGHT HOVER (cursor-follow glow) ────────────────── */
const spot = e => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
};

/* ─── SCROLL REVEAL (re-runs when dynamic content loads) ──── */
function useReveal(deps = []) {
  useEffect(() => {
    const obs = new IntersectionObserver(
      entries => entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vis'); obs.unobserve(e.target); } }),
      { threshold: 0.08, rootMargin: '0px 0px -60px 0px' }
    );
    document.querySelectorAll('.reveal:not(.vis)').forEach(el => obs.observe(el));
    return () => obs.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/* ─── TYPING EFFECT ───────────────────────────────────────── */
function TypeWriter({ words }) {
  const [idx, setIdx] = useState(0);
  const [text, setText] = useState('');
  const [deleting, setDeleting] = useState(false);
  useEffect(() => {
    const word = words[idx % words.length];
    const speed = deleting ? 35 : 75;
    const timer = setTimeout(() => {
      if (!deleting && text === word) { setTimeout(() => setDeleting(true), 1800); return; }
      if (deleting && text === '') { setDeleting(false); setIdx(i => i + 1); return; }
      setText(deleting ? word.slice(0, text.length - 1) : word.slice(0, text.length + 1));
    }, speed);
    return () => clearTimeout(timer);
  }, [text, deleting, idx, words]);
  return <span className="typed">{text}<span className="cursor" /></span>;
}

/* ─── ANIMATED COUNTER ────────────────────────────────────── */
function Counter({ value }) {
  const ref = useRef(null);
  const target = parseInt(value, 10) || 0;
  const suffix = value.replace(/^\d+/, '');
  const [n, setN] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      obs.disconnect();
      const t0 = performance.now(), dur = 1400;
      const tick = t => {
        const p = Math.min(1, (t - t0) / dur);
        setN(Math.round(target * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    obs.observe(el);
    return () => obs.disconnect();
  }, [target]);
  return <span ref={ref}>{n}{suffix}</span>;
}

/* ─── STATIC DATA ─────────────────────────────────────────── */
const roles = ["IT Infrastructure Expert", "React Developer", "Network Engineer", "Hardware Specialist", "Software Trainer"];

const whatIDo = [
  { icon:"server", title:"IT Infrastructure & Networking", desc:"Full-stack infrastructure — Windows Server, Active Directory, HPE switch management, VLAN configuration, file server setup with permissions, network printer sharing, and end-to-end network troubleshooting." },
  { icon:"shield", title:"Security & Access Systems",      desc:"Sophos firewall management, CCTV/IP camera installation, biometric attendance device setup (installation, admin unlock), access control systems, and VPN configuration for secure remote access." },
  { icon:"wrench", title:"Hardware & Technical Support",    desc:"Computer and laptop repair, PC assembly, server hardware configuration, peripheral setup, helpdesk support, and preventive maintenance — plus hands-on training for any software platform." },
  { icon:"code",   title:"Software & Development",          desc:"Custom utility tools that simplify daily workflows, full web and mobile apps with React & React Native, VMware virtualization, and deployment via modern CI/CD pipelines." },
];

const capabilities = [
  { cat:"Server & Virtualization", icon:"server", items:["Windows Server Administration","Active Directory & Group Policy","File Server Setup & Configuration","File/Folder Sharing & Permissions","VMware vSphere / ESXi","Server Hardware Configuration","Backup & Disaster Recovery","User Account Management"] },
  { cat:"Networking",              icon:"globe",  items:["HPE Switch Management & Configuration","VLAN Setup & Management","Network Printer Sharing","Sophos Firewall Rules & Policies","VPN Configuration","TCP/IP, DNS, DHCP","Network Troubleshooting & Diagnostics","Structured Cabling & Rack Setup"] },
  { cat:"Security & Access",       icon:"shield", items:["CCTV / IP Camera Installation & Config","Access Control System Installation","Biometric Attendance Device Setup","Attendance Device Admin Unlock","Attendance Software Management","Sophos Firewall Security","Secure Remote Access"] },
  { cat:"Hardware & Support",      icon:"wrench", items:["Computer & Laptop Repair","PC Assembly & Build","Hardware Troubleshooting","Peripheral Installation","Printer Setup & Maintenance","IT Helpdesk & User Support","Preventive Maintenance","Asset Tracking & Lifecycle Management"] },
  { cat:"Software & Training",     icon:"book",   items:["Attendance Software Training","Any Software Training & Onboarding","Custom Utility Tool Development","Office Suite & Productivity Tools","POS System Setup","Documentation & SOPs","Remote Desktop Support","End-User Training Programs"] },
  { cat:"Development & Cloud",     icon:"cloud",  items:["React & React Native (Expo)","TypeScript / JavaScript","Firebase (Firestore, Auth)","Vite & Modern Build Tools","AWS Cloud Services","Vercel & CI/CD Deployment","Git & GitHub","AdMob Integration","HTML / CSS","Docker Basics","EAS Build & Release"] },
];

const marquee = ["Windows Server","Active Directory","Sophos Firewall","VMware ESXi","HPE Aruba","VLAN","VPN","React","React Native","Expo","TypeScript","Firebase","AWS","Vercel","Python","Flask","Node.js","Socket.io","Docker","Git"];

const projects = [
  { icon:"wallet",   name:"CashMate Nepal",    desc:"Business ledger & personal finance app — React Native, Firebase real-time sync, AdMob monetization, deployed on Vercel.", link:"https://cashmate.rajibadhikari.com.np", tags:["React Native","Expo","Firebase","TypeScript","AdMob"], internal:false },
  { icon:"globe",    name:"Portfolio Website", desc:"This site — dynamic CMS with Firebase admin panel for gallery & downloads, deployed on Vercel with CI/CD.", link:"https://rajibadhikari.com.np", tags:["React","Vite","Firebase","Vercel"], internal:false },
  { icon:"chat",     name:"LocalChat",         desc:"Self-hosted internal messaging platform — real-time chat with Socket.io, native camera capture with in-app cropping, delivery/read receipts, reply & edit, and role-based admin controls. Shipped as a web app, installable PWA, and a native Android app (Capacitor), all running on a private local server with automated backups.", link:null, tags:["Node.js","Express","Socket.io","React","Capacitor","Android","PWA"], internal:true },
  { icon:"bell",     name:"RenewalRadar",      desc:"Internal enterprise renewal & reminder management system — automated email alerts, Nepal timezone scheduling, role-based access, Excel import/export, and calendar dashboard.", link:null, tags:["Python","Flask","SQLAlchemy","APScheduler","Zoho SMTP","IIS"], internal:true },
  { icon:"database", name:"AssetVault",        desc:"Internal IT asset lifecycle management system — hardware & software inventory tracking, assignment logs, maintenance schedules, and depreciation reporting for enterprise infrastructure.", link:null, tags:["Python","Flask","SQLite","Bootstrap","Windows Server"], internal:true },
];

const experience = [
  { icon:"server", role:"Assistant Manager – IT", company:"Hospitality & IT Industry", period:"2015 – Present", desc:"End-to-end IT operations — server administration, Active Directory, Sophos firewall, CCTV infrastructure, network troubleshooting, and user support. Over a decade of hands-on experience keeping critical systems running 24/7." },
  { icon:"code",   role:"Frontend & Mobile Developer", company:"Freelance / Personal Projects", period:"2024 – Present", desc:"Designing and shipping production web and mobile apps using React, React Native (Expo), and Firebase. Focus on clean UI, performance, and real-world deployment." },
];

const stats = [
  { num:"10+", label:"Years in IT" },
  { num:"5+",  label:"Projects Built" },
  { num:"50+", label:"Systems Managed" },
  { num:"100%",label:"Uptime Focus" },
];

/* ─── ACTIVE-SECTION TRACKING (scrollspy) ───────────────── */
function useActiveSection(ids) {
  const [active, setActive] = useState(ids[0]);
  const key = ids.join(',');
  useEffect(() => {
    const els = key.split(',').map(id => document.getElementById(id)).filter(Boolean);
    if (!els.length) return;
    const obs = new IntersectionObserver(
      entries => entries.forEach(e => { if (e.isIntersecting) setActive(e.target.id); }),
      { rootMargin: '-40% 0px -55% 0px', threshold: 0 }
    );
    els.forEach(el => obs.observe(el));
    return () => obs.disconnect();
  }, [key]);
  return active;
}

/* ─── NAVBAR ─────────────────────────────────────────────── */
function Navbar({ hasGallery, hasDownloads }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const close = () => setOpen(false);
  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 30);
    h();
    window.addEventListener('scroll', h, { passive: true });
    return () => window.removeEventListener('scroll', h);
  }, []);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  const links = [
    { label:"About",      href:"#about" },
    { label:"Services",   href:"#services" },
    { label:"Skills",     href:"#stack" },
    { label:"Experience", href:"#experience" },
    { label:"Projects",   href:"#projects" },
    ...(hasGallery   ? [{ label:"Gallery",   href:"#gallery" }] : []),
    ...(hasDownloads ? [{ label:"Downloads", href:"#downloads" }] : []),
    { label:"Contact",    href:"#contact" },
  ];
  const active = useActiveSection(links.map(l => l.href.slice(1)));

  return (
    <>
      <nav className={`nav ${scrolled ? 'nav--scrolled' : ''}`}>
        <div className="nav__inner">
          <a href="#" className="nav__logo" onClick={close}>
            <span className="nav__mark">R</span>
            <span>Rajib<span className="nav__logo-dot">.</span></span>
          </a>
          <ul className="nav__links">
            {links.map(l => (
              <li key={l.label}>
                <a className={`nav__link${active === l.href.slice(1) ? ' nav__link--active' : ''}`} href={l.href}>
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <a className="btn btn--gold btn--sm nav__cta" href="#contact">Let's Talk <Icon name="arrow" size={14} /></a>
          <button className={`burger ${open ? 'burger--open' : ''}`} onClick={() => setOpen(o => !o)} aria-label="Menu" aria-expanded={open}>
            <span /><span />
          </button>
        </div>
      </nav>
      <div className={`mob-menu${open ? ' mob-menu--open' : ''}`}>
        {links.map((l, i) => (
          <a key={l.label} style={{ '--i': i }}
            className={`mob-menu__link${active === l.href.slice(1) ? ' mob-menu__link--active' : ''}`}
            href={l.href} onClick={close}>
            <span className="mob-menu__num">0{i + 1}</span>{l.label}
          </a>
        ))}
        <a className="btn btn--gold mob-menu__cta" href="#contact" onClick={close}>Let's Talk</a>
      </div>
    </>
  );
}

/* ─── CONTACT FORM ───────────────────────────────────────── */
function ContactForm() {
  const [form, setForm] = useState({ name:'', email:'', message:'' });
  const [status, setStatus] = useState('idle');
  const onChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  const onSubmit = async e => {
    e.preventDefault();
    setStatus('sending');
    try {
      const emailjs = (await import('@emailjs/browser')).default;
      await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, form, EMAILJS_PUBLIC_KEY);
      setStatus('success');
      setForm({ name:'', email:'', message:'' });
    } catch { setStatus('error'); }
  };
  return (
    <form className="c-form" onSubmit={onSubmit}>
      <div className="c-form__row">
        <label className="c-form__group">
          <span>Name</span>
          <input name="name" type="text" value={form.name} onChange={onChange} placeholder="Your name" required />
        </label>
        <label className="c-form__group">
          <span>Email</span>
          <input name="email" type="email" value={form.email} onChange={onChange} placeholder="you@company.com" required />
        </label>
      </div>
      <label className="c-form__group">
        <span>Message</span>
        <textarea name="message" rows={5} value={form.message} onChange={onChange} placeholder="Tell me about your project or role..." required />
      </label>
      {status === 'success' && <p className="c-form__ok">✓ Message sent! Rajib will reply soon.</p>}
      {status === 'error' && <p className="c-form__err">Something went wrong. Try rajibadh@gmail.com directly.</p>}
      <button type="submit" className="btn btn--gold c-form__btn" disabled={status === 'sending'}>
        {status === 'sending' ? 'Sending...' : <>Send Message <Icon name="arrow" size={16} /></>}
      </button>
    </form>
  );
}

/* ─── BACK TO TOP ────────────────────────────────────────── */
function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const h = () => setShow(window.scrollY > 600);
    window.addEventListener('scroll', h, { passive: true });
    return () => window.removeEventListener('scroll', h);
  }, []);
  return (
    <button className={`btt${show ? ' btt--show' : ''}`} onClick={() => window.scrollTo({ top:0, behavior:'smooth' })} aria-label="Back to top">
      <Icon name="up" size={18} />
    </button>
  );
}

/* ─── SECTION HEADER ─────────────────────────────────────── */
function SecHead({ num, label, title, em, sub }) {
  return (
    <header className="sec__head reveal">
      <div className="sec__label"><span>{num}</span>{label}</div>
      <h2 className="sec__title">{title} {em && <em>{em}</em>}</h2>
      {sub && <p className="sec__sub">{sub}</p>}
    </header>
  );
}

/* ─── MAIN ───────────────────────────────────────────────── */
export default function Portfolio() {
  const [gallery, setGallery] = useState([]);
  const [downloads, setDownloads] = useState([]);
  const [lightbox, setLightbox] = useState(null);
  useReveal([gallery.length, downloads.length]);

  useEffect(() => {
    const qG = query(collection(db,'gallery'), orderBy('createdAt','desc'));
    const qD = query(collection(db,'downloads'), orderBy('createdAt','desc'));
    const unG = onSnapshot(qG, s => setGallery(s.docs.map(d => ({ id:d.id,...d.data() }))));
    const unD = onSnapshot(qD, s => setDownloads(s.docs.map(d => ({ id:d.id,...d.data() }))));
    return () => { unG(); unD(); };
  }, []);

  useEffect(() => {
    if (!lightbox) return;
    const k = e => e.key === 'Escape' && setLightbox(null);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [lightbox]);

  return (
    <>
      <div className="bg-fx" aria-hidden="true">
        <div className="bg-fx__orb bg-fx__orb--1" />
        <div className="bg-fx__orb bg-fx__orb--2" />
        <div className="bg-fx__grid" />
        <div className="bg-fx__noise" />
      </div>

      <Navbar hasGallery={gallery.length > 0} hasDownloads={downloads.length > 0} />

      {/* ── HERO ── */}
      <section className="hero">
        <div className="hero__grid">
          <div className="hero__text">
            <div className="hero__badge"><span className="hero__dot" />Available for work · Kathmandu</div>
            <h1 className="hero__name">
              <span className="hero__hello">Hi, I'm</span>
              Rajib <em>Adhikari.</em>
            </h1>
            <p className="hero__tagline">I keep systems <em>running</em> & build apps that <em>ship.</em></p>
            <div className="hero__roles">
              <span className="hero__prompt">~/rajib $</span> <TypeWriter words={roles} />
            </div>
            <p className="hero__desc">
              10+ years keeping enterprise systems rock-solid. Now building modern web & mobile apps with React and Expo — bridging infrastructure and innovation from Kathmandu.
            </p>
            <div className="hero__btns">
              <a href="#contact" className="btn btn--gold btn--lg">Get In Touch <Icon name="arrow" size={16} /></a>
              <a href="#projects" className="btn btn--ghost btn--lg">View Projects</a>
            </div>
          </div>

          <div className="hero__visual">
            <div className="portrait">
              <div className="portrait__ring" />
              <div className="portrait__frame">
                <img src={profile} alt="Rajib Adhikari" className="portrait__img" />
                <div className="portrait__shade" />
                <div className="portrait__meta">
                  <strong>Rajib Adhikari</strong>
                  <span>Assistant Manager – IT</span>
                </div>
              </div>
              <div className="chip chip--a"><Icon name="shield" size={16} />Sophos Firewall</div>
              <div className="chip chip--b"><Icon name="code" size={16} />React Native</div>
              <div className="chip chip--c"><span className="hero__dot" />All systems operational</div>
            </div>
          </div>
        </div>

        <div className="stats reveal">
          {stats.map(s => (
            <div className="stats__item" key={s.label}>
              <strong><Counter value={s.num} /></strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ── MARQUEE ── */}
      <div className="marquee" aria-hidden="true">
        <div className="marquee__track">
          {[...marquee, ...marquee].map((t, i) => <span key={i}>{t}<i>✦</i></span>)}
        </div>
      </div>

      <div className="wrap">

        {/* ── ABOUT ── */}
        <section className="sec" id="about">
          <SecHead num="01" label="About" title="The" em="backstory" />
          <div className="about">
            <div className="about__main reveal">
              <p className="about__lead">I've spent over a decade in enterprise IT — keeping servers alive, networks secure, and users productive across high-availability environments in Nepal's hospitality and gaming industry.</p>
              <p>In recent years, I've expanded into full-stack development — building and shipping production apps with React, React Native, Firebase, and modern tooling. I believe the best IT professionals understand both the infrastructure and the code that runs on it.</p>
              <p>When I'm not managing firewalls or writing components, I'm exploring cloud platforms, contributing to side projects, and looking for the next problem worth solving.</p>
            </div>
            <div className="about__highlights reveal">
              {[
                { i:"target",    k:"Focus",    v:"Enterprise IT + Modern Dev" },
                { i:"pin",       k:"Based in", v:"Kathmandu, Nepal" },
                { i:"briefcase", k:"Industry", v:"Hospitality / IT Services" },
                { i:"rocket",    k:"Status",   v:"Open to opportunities" },
              ].map(h => (
                <div className="about__hl" key={h.k}>
                  <span className="about__hl-icon"><Icon name={h.i} size={18} /></span>
                  <div><strong>{h.k}</strong><span>{h.v}</span></div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── SERVICES ── */}
        <section className="sec" id="services">
          <SecHead num="02" label="What I do" title="Services &" em="expertise" sub="From the server rack to the app store — one person who understands the whole stack." />
          <div className="services">
            {whatIDo.map((s, i) => (
              <article className="svc card spot reveal" key={s.title} style={{'--delay': `${i * 0.08}s`}} onMouseMove={spot}>
                <div className="svc__top">
                  <div className="icon-box"><Icon name={s.icon} /></div>
                  <span className="svc__num">0{i + 1}</span>
                </div>
                <h3 className="svc__title">{s.title}</h3>
                <p className="svc__desc">{s.desc}</p>
              </article>
            ))}
          </div>
        </section>

        {/* ── SKILLS ── */}
        <section className="sec" id="stack">
          <SecHead num="03" label="Skills" title="Technical" em="toolkit" />
          <div className="skills-grid">
            {capabilities.map((g, i) => (
              <div className="sk card spot reveal" key={g.cat} style={{'--delay': `${(i % 3) * 0.08}s`}} onMouseMove={spot}>
                <div className="sk__head">
                  <span className="icon-box icon-box--sm"><Icon name={g.icon} size={18} /></span>
                  <h3 className="sk__cat">{g.cat}</h3>
                  <span className="sk__count">{g.items.length}</span>
                </div>
                <div className="sk__pills">
                  {g.items.map(t => <span className="pill" key={t}>{t}</span>)}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── EXPERIENCE ── */}
        <section className="sec" id="experience">
          <SecHead num="04" label="Career" title="Experience" />
          <div className="timeline">
            {experience.map((e, i) => (
              <div className="tl reveal" key={i} style={{'--delay': `${i * 0.12}s`}}>
                <div className="tl__period">{e.period}</div>
                <div className="tl__marker"><Icon name={e.icon} size={18} /></div>
                <div className="tl__body card">
                  <h3>{e.role}</h3>
                  <div className="tl__company">{e.company}</div>
                  <p>{e.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── PROJECTS ── */}
        <section className="sec" id="projects">
          <SecHead num="05" label="Work" title="Selected" em="projects" sub="Live products and internal enterprise tools — built, deployed and maintained." />
          <div className="projs">
            {projects.map((p, i) => (
              <article className={`proj card spot reveal${i < 2 ? ' proj--featured' : ''}`} key={p.name} style={{'--delay': `${(i % 2) * 0.1}s`}} onMouseMove={spot}>
                <div className="proj__head">
                  <div className="icon-box"><Icon name={p.icon} /></div>
                  {p.internal
                    ? <span className="badge"><Icon name="lock" size={12} />Internal Tool</span>
                    : <span className="badge badge--live"><span className="hero__dot" />Live</span>}
                </div>
                <h3 className="proj__title">{p.name}</h3>
                <p className="proj__desc">{p.desc}</p>
                <div className="proj__tags">{p.tags.map(t => <span key={t} className="pill pill--sm">{t}</span>)}</div>
                {p.link
                  ? <a className="proj__link" href={p.link} target="_blank" rel="noreferrer">View Live <Icon name="arrow" size={15} /></a>
                  : <span className="proj__link proj__link--internal">Enterprise / Private Deployment</span>}
              </article>
            ))}
          </div>
        </section>

        {/* ── GALLERY ── */}
        {gallery.length > 0 && (
          <section className="sec" id="gallery">
            <SecHead num="06" label="Gallery" title="On the" em="job" />
            <div className="gal">
              {gallery.map(p => (
                <button className="gal__item reveal" key={p.id} onClick={() => setLightbox(p)}>
                  <img src={p.url} alt={p.title||''} loading="lazy" />
                  {p.title && <div className="gal__over"><span>{p.title}</span></div>}
                </button>
              ))}
            </div>
          </section>
        )}

        {/* ── DOWNLOADS ── */}
        {downloads.length > 0 && (
          <section className="sec" id="downloads">
            <SecHead num={gallery.length ? '07' : '06'} label="Downloads" title="Software &" em="tools" />
            <div className="dls">
              {downloads.map(dl => (
                <div className="dl card spot reveal" key={dl.id} onMouseMove={spot}>
                  <span className="dl__icon">{dl.icon || <Icon name="download" />}</span>
                  <div className="dl__info">
                    <h3>{dl.name}{dl.version && <span className="dl__ver">v{dl.version}</span>}</h3>
                    <p>{dl.description}</p>
                    {dl.category && <span className="dl__cat">{dl.category}</span>}
                  </div>
                  <a className="btn btn--ghost btn--sm" href={dl.url} target="_blank" rel="noreferrer"><Icon name="download" size={15} />Get</a>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── CONTACT ── */}
        <section className="sec" id="contact">
          <div className="contact reveal">
            <div className="contact__info">
              <div className="sec__label"><span>✦</span>Contact</div>
              <h2 className="contact__title">Let's build something <em>great</em> together.</h2>
              <p className="contact__lead">Open for IT roles, freelance projects, and collaboration opportunities.</p>
              <div className="contact__cards">
                <a className="contact__card" href="mailto:rajibadh@gmail.com">
                  <span className="icon-box icon-box--sm"><Icon name="mail" size={18} /></span>
                  <div><strong>Email</strong><span>rajibadh@gmail.com</span></div>
                  <Icon name="arrow" size={16} />
                </a>
                <div className="contact__card">
                  <span className="icon-box icon-box--sm"><Icon name="pin" size={18} /></span>
                  <div><strong>Location</strong><span>Kathmandu, Nepal</span></div>
                </div>
              </div>
            </div>
            <div className="contact__form-wrap">
              <ContactForm />
            </div>
          </div>
        </section>

      </div>

      {/* ── FOOTER ── */}
      <footer className="footer">
        <div className="footer__inner">
          <div className="footer__top">
            <p className="footer__cta">Have a project in mind? <a href="#contact">Let's talk <Icon name="arrow" size={16} /></a></p>
            <div className="footer__links">
              <a href="#about">About</a>
              <a href="#projects">Projects</a>
              <a href="mailto:rajibadh@gmail.com">Email</a>
              <a href="https://cashmate.rajibadhikari.com.np" target="_blank" rel="noreferrer">CashMate</a>
            </div>
          </div>
          <div className="footer__word" aria-hidden="true">RAJIB<span>.</span></div>
          <div className="footer__bottom">
            <span>© {new Date().getFullYear()} Rajib Adhikari</span>
            <span>Crafted in Kathmandu, Nepal</span>
          </div>
        </div>
      </footer>

      {/* ── LIGHTBOX ── */}
      {lightbox && (
        <div className="lb" onClick={() => setLightbox(null)}>
          <div className="lb__inner" onClick={e => e.stopPropagation()}>
            <img src={lightbox.url} alt={lightbox.title||''} />
            {lightbox.title && <p className="lb__title">{lightbox.title}</p>}
            {lightbox.description && <p className="lb__desc">{lightbox.description}</p>}
            <button className="lb__close" onClick={() => setLightbox(null)} aria-label="Close">✕</button>
          </div>
        </div>
      )}

      <BackToTop />
    </>
  );
}
