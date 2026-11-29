import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Droplets,
  FileText,
  Globe,
  ImagePlus,
  Landmark,
  Lightbulb,
  MapPin,
  Mic,
  PawPrint,
  RefreshCw,
  Route as RoadIcon,
  Search,
  ShieldCheck,
  Smartphone,
  Trash2,
  Trees,
  Users,
  Zap,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import LanguageModal from '../components/LanguageModal';
import '../styles/home.css';

const FAQ_ITEMS = [
  {
    q: 'How do I register a complaint?',
    a: (
      <>
        Click <strong>Register Complaint</strong> on the homepage. Choose either{' '}
        <strong>Anonymous Complaint</strong> or <strong>Share My Details</strong>, select your
        village and category, optionally dictate in English or Telugu, attach up to 6 photos, or
        pin the issue location on the map. Your Complaint ID appears on screen right away.
      </>
    ),
  },
  {
    q: 'Can I track my complaint status?',
    a: (
      <>
        Yes. Open <strong>Track Complaint</strong> and enter your Complaint ID and registered mobile
        number. You will see the current stage and official status history, and the page refreshes
        automatically while open.
      </>
    ),
  },
  {
    q: 'Do I need an account to file or support a complaint?',
    a: (
      <>
        No citizen account or password is required to register, look up, track, or support a
        complaint. Save your Complaint ID and mobile number to check status updates anytime.
      </>
    ),
  },
  {
    q: 'Can I upload photos with my complaint?',
    a: (
      <>
        Yes. You can attach up to <strong>6 photos</strong> (JPG, JPEG, or PNG) per complaint from
        your phone or computer to help Panchayat officials review the issue accurately.
      </>
    ),
  },
  {
    q: 'Can I use voice input for my complaint?',
    a: (
      <>
        Yes. In supported browsers, select <strong>English (India)</strong> or{' '}
        <strong>తెలుగు (Telugu)</strong> next to the microphone button on the complaint form to
        dictate text directly into the description box. Typing is always available too.
      </>
    ),
  },
  {
    q: 'How is resolution feedback handled?',
    a: (
      <>
        Once Panchayat officials mark your complaint as <strong>Resolved</strong>, you can submit a
        star rating and confirmation or reopen the complaint from the Track Complaint page if the
        issue remains unresolved.
      </>
    ),
  },
  {
    q: 'How does citizen privacy work?',
    a: (
      <>
        You control your privacy at registration: in <strong>Anonymous Complaint</strong> mode your
        name is not collected and your mobile number is hidden from Panchayat dashboards; in{' '}
        <strong>Share My Details</strong> mode your details are shared only after you explicitly
        agree in the consent dialog. Public maps display only approximate locations.
      </>
    ),
  },
];

const CATEGORIES = [
  {
    icon: Lightbulb,
    tag: 'Infrastructure',
    title: 'Street Lights',
    desc: 'Broken or missing lights on roads and public spaces.',
  },
  {
    icon: RoadIcon,
    tag: 'Transport',
    title: 'Roads',
    desc: 'Potholes, damaged roads, or missing road signs.',
  },
  {
    icon: Droplets,
    tag: 'Utilities',
    title: 'Water Supply',
    desc: 'No water supply, contamination, or leaking pipelines.',
  },
  {
    icon: Trash2,
    tag: 'Cleanliness',
    title: 'Sanitation',
    desc: 'Garbage overflow, blocked drains, or sanitation issues.',
  },
  {
    icon: Trees,
    tag: 'Surroundings',
    title: 'Environment',
    desc: 'Illegal dumping, tree damage, or local pollution incidents.',
  },
  {
    icon: Zap,
    tag: 'Power',
    title: 'Electricity',
    desc: 'Power cuts, exposed wiring, or faulty transformers.',
  },
  {
    icon: Building2,
    tag: 'Civic Spaces',
    title: 'Public Infrastructure',
    desc: 'Damaged schools, health centres, or community halls.',
  },
  {
    icon: PawPrint,
    tag: 'Safety',
    title: 'Animal Issues',
    desc: 'Stray animals, injured cattle, or livestock hazards.',
  },
];

const PILLARS = [
  {
    icon: ShieldCheck,
    title: 'Anonymous or Consent',
    desc: 'Choose full anonymity or explicit contact consent.',
  },
  {
    icon: RefreshCw,
    title: 'Auto Status Refresh',
    desc: 'Status updates refresh cleanly while tracking is open.',
  },
  {
    icon: MapPin,
    title: 'Privacy-Safe Mapping',
    desc: 'Optional GPS pin with approximate public areas.',
  },
  {
    icon: Users,
    title: 'Zero Login Needed',
    desc: 'File, track, and support complaints without accounts.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    icon: FileText,
    title: 'Register Complaint',
    desc: 'Choose privacy mode, add issue details, optional photos, voice input, or map pin.',
  },
  {
    step: '02',
    icon: Landmark,
    title: 'Panchayat Review',
    desc: 'Authorized officials in your village Panchayat verify and assign the complaint.',
  },
  {
    step: '03',
    icon: Search,
    title: 'Track Progress',
    desc: 'Follow each stage live on Track Complaint with your Complaint ID and mobile.',
  },
  {
    step: '04',
    icon: CheckCircle2,
    title: 'Confirm Resolution',
    desc: 'Rate completed work or reopen the complaint if the issue needs attention.',
  },
];

const CAPABILITY_CARDS = [
  {
    icon: ShieldCheck,
    value: '2 Modes',
    label: 'Privacy Choices',
    desc: 'File under Anonymous Complaint or explicit Share My Details consent.',
  },
  {
    icon: ImagePlus,
    value: 'Up to 6',
    label: 'Evidence Photos',
    desc: 'Attach clear JPG or PNG photos to help Panchayat field inspections.',
  },
  {
    icon: Globe,
    value: '3 Languages',
    label: 'Multilingual Access',
    desc: 'Switch portal language seamlessly between English, Telugu, and Hindi.',
  },
  {
    icon: CheckCircle2,
    value: '6 Stages',
    label: 'Tracked Lifecycle',
    desc: 'Submitted, Verified, Assigned, In Progress, Resolved, or Rejected.',
  },
];

export default function HomePage() {
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    document.title = 'GRAMSETU - Village Grievance Management Portal';
  }, []);

  return (
    <div className="page-home">
      <Navbar />

      <main>
        {/* HERO SECTION */}
        <section className="home-hero-section">
          <div className="gs-container">
            <div className="home-hero-card">
              <video className="home-hero-video" autoPlay loop muted playsInline>
                <source src="/banner.mp4" type="video/mp4" />
              </video>
              <div className="home-hero-scrim" aria-hidden="true" />

              <div className="home-hero-content">
                <div className="home-eyebrow" data-lang="hero_badge">
                  <ShieldCheck size={15} />
                  <span>Citizen-First Village Governance</span>
                </div>

                <h1 className="home-hero-title" data-lang="hero_title">
                  Stronger Villages
                  <br />
                  Start with{' '}
                  <span className="home-hero-highlight">Your Voice.</span>
                </h1>

                <p className="home-hero-desc" data-lang="hero_desc">
                  Report local civic issues directly to your Gram Panchayat, choose anonymous or
                  consented reporting, and follow every update transparently from submission to
                  resolution.
                </p>

                <div className="home-hero-actions">
                  <Link to="/complaint" className="gs-btn gs-btn-orange" data-lang="complaint_btn">
                    <FileText size={17} />
                    <span>File a Complaint</span>
                    <ArrowRight size={16} />
                  </Link>
                  <Link to="/track" className="gs-btn gs-btn-secondary" data-lang="track_btn">
                    <Search size={17} />
                    <span>Track Complaint</span>
                  </Link>
                  <Link to="/map" className="gs-btn gs-btn-sage">
                    <MapPin size={17} />
                    <span>View Village Map</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* OVERLAPPING 4-PILLAR TRUST STRIP */}
            <div className="home-trust-strip" aria-label="Portal highlights">
              {PILLARS.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="home-trust-item">
                    <div className="home-trust-icon">
                      <Icon size={20} />
                    </div>
                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* CATEGORIES GRID */}
        <section id="categories" className="home-section">
          <div className="gs-container">
            <div className="home-section-head home-section-head--split">
              <div>
                <span className="home-section-pill">What Can You Report</span>
                <h2 className="home-section-title">Community Issue Categories</h2>
                <p className="home-section-sub">
                  Select a category when filing your complaint so your Panchayat can route it quickly.
                </p>
              </div>
              <Link to="/complaint" className="gs-btn gs-btn-secondary">
                <span>Start New Report</span>
                <ArrowRight size={16} />
              </Link>
            </div>

            <div className="home-cat-grid">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                return (
                  <Link key={cat.title} to="/complaint" className="home-cat-card">
                    <div className="home-cat-top">
                      <span className="home-cat-icon">
                        <Icon size={22} />
                      </span>
                      <span className="home-cat-tag">{cat.tag}</span>
                    </div>
                    <h3>{cat.title}</h3>
                    <p>{cat.desc}</p>
                    <span className="home-cat-link">
                      Report issue <ArrowRight size={14} />
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="how-it-works" className="home-section home-section--sage">
          <div className="gs-container">
            <div className="home-section-head home-section-head--center">
              <span className="home-section-pill">How It Works</span>
              <h2 className="home-section-title">Simple. Transparent. Accountable.</h2>
              <p className="home-section-sub">
                Four structured steps connect your complaint from your device to your local Panchayat.
              </p>
            </div>

            <div className="home-steps-grid">
              {WORKFLOW_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.step} className="home-step-card">
                    <div className="home-step-top">
                      <span className="home-step-icon">
                        <Icon size={21} />
                      </span>
                      <span className="home-step-num">Step {item.step}</span>
                    </div>
                    <h3>{item.title}</h3>
                    <p>{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* WHY GRAMSETU & CAPABILITIES */}
        <section id="about" className="home-section">
          <div className="gs-container">
            <div className="home-split-card">
              <div className="home-split-visual">
                <div className="home-preview-phone">
                  <div className="home-preview-head">
                    <span className="home-preview-dot" />
                    <span>Complaint Status Preview</span>
                  </div>
                  <div className="home-preview-id">GS-2026-00124</div>
                  <div className="home-preview-row">
                    <span>Privacy Mode</span>
                    <strong>Anonymous Citizen</strong>
                  </div>
                  <div className="home-preview-row">
                    <span>Current Stage</span>
                    <span className="gs-status-pill in-progress">In Progress</span>
                  </div>
                  <div className="home-preview-bar">
                    <span />
                  </div>
                  <div className="home-preview-note">
                    <ShieldCheck size={15} />
                    <span>Personal details stay protected across every stage.</span>
                  </div>
                </div>
              </div>

              <div className="home-split-body">
                <span className="home-section-pill">Why GramSetu</span>
                <h2 className="home-section-title">
                  Built for Every Citizen. Designed for Trust.
                </h2>
                <p className="home-section-sub">
                  Accessible tools let villagers document issues accurately without visiting offices
                  repeatedly.
                </p>

                <ul className="home-feature-list">
                  <li>
                    <span className="home-feature-icon">
                      <ShieldCheck size={18} />
                    </span>
                    <div>
                      <h4>Flexible Privacy Controls</h4>
                      <p>
                        Submit completely anonymously or agree explicitly before sharing contact
                        details with Panchayat officials.
                      </p>
                    </div>
                  </li>
                  <li>
                    <span className="home-feature-icon">
                      <Mic size={18} />
                    </span>
                    <div>
                      <h4>English &amp; Telugu Voice Input</h4>
                      <p>
                        Speak naturally to fill complaint descriptions faster in supported browsers.
                      </p>
                    </div>
                  </li>
                  <li>
                    <span className="home-feature-icon">
                      <MapPin size={18} />
                    </span>
                    <div>
                      <h4>Optional Map Location Pin</h4>
                      <p>
                        Help officials locate the exact street or culvert while keeping public map
                        pins approximate.
                      </p>
                    </div>
                  </li>
                  <li>
                    <span className="home-feature-icon">
                      <Smartphone size={18} />
                    </span>
                    <div>
                      <h4>Find Lost Complaint IDs</h4>
                      <p>
                        Retrieve your submitted Complaint IDs anytime using your registered 10-digit
                        mobile number.
                      </p>
                    </div>
                  </li>
                </ul>
              </div>
            </div>

            <div className="home-cap-grid" aria-label="Portal capabilities">
              {CAPABILITY_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <div key={card.label} className="home-cap-card">
                    <span className="home-cap-icon">
                      <Icon size={20} />
                    </span>
                    <div className="home-cap-value">{card.value}</div>
                    <h3>{card.label}</h3>
                    <p>{card.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* FAQ SECTION */}
        <section id="faq" className="home-section home-section--cream">
          <div className="gs-container">
            <div className="home-section-head home-section-head--center">
              <span className="home-section-pill">
                <CircleHelp size={14} /> Help &amp; FAQ
              </span>
              <h2 className="home-section-title">Frequently Asked Questions</h2>
              <p className="home-section-sub">
                Clear answers about filing, privacy options, tracking, and resolution feedback.
              </p>
            </div>

            <div className="home-faq-layout">
              <div className="home-faq-list">
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item.q} className={`home-faq-item${isOpen ? ' open' : ''}`}>
                      <button
                        type="button"
                        className="home-faq-q"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                      >
                        <span>{item.q}</span>
                        <ChevronDown size={18} className="home-faq-chevron" />
                      </button>
                      {isOpen && <div className="home-faq-a">{item.a}</div>}
                    </div>
                  );
                })}
              </div>

              <aside className="home-faq-side">
                <div className="home-faq-side-icon">
                  <Search size={24} />
                </div>
                <h3>Already Filed a Complaint?</h3>
                <p>
                  Enter your Complaint ID on the tracking page to view live Panchayat remarks,
                  upload history, community support votes, and feedback options.
                </p>
                <Link to="/track" className="gs-btn gs-btn-primary" style={{ width: '100%' }}>
                  <span>Track Your Complaint</span>
                  <ArrowRight size={16} />
                </Link>
              </aside>
            </div>
          </div>
        </section>

        {/* FOREST GREEN CTA BANNER (Pomaii Bottom Banner Inspired) */}
        <section className="home-cta-section">
          <div className="gs-container">
            <div className="home-cta-banner">
              <div className="home-cta-copy">
                <span className="home-cta-kicker">GramSetu Civic Portal</span>
                <h2>Ready to Report an Issue in Your Village?</h2>
                <p>
                  Submit your concern to your Gram Panchayat in minutes or explore ongoing public
                  complaints across villages on the community map.
                </p>
              </div>
              <div className="home-cta-actions">
                <Link to="/complaint" className="gs-btn gs-btn-orange">
                  <FileText size={17} />
                  <span>Register a Complaint</span>
                  <ArrowRight size={16} />
                </Link>
                <Link to="/map" className="gs-btn gs-btn-secondary">
                  <MapPin size={17} />
                  <span>Explore Map</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
      <LanguageModal />
    </div>
  );
}
