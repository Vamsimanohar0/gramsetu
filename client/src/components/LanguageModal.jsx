import { Globe, ChevronRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function LanguageModal() {
  const { showModal, setLanguage } = useLanguage();

  if (!showModal) {
    return null;
  }

  return (
    <div className="language-modal" id="languageModal" role="dialog" aria-modal="true" aria-labelledby="langModalTitle">
      <div className="language-card">
        <div className="language-modal-icon" aria-hidden="true">
          <Globe size={26} />
        </div>
        <h2 id="langModalTitle">Welcome to GramSetu</h2>
        <p>Select your preferred portal language to continue.</p>
        <button type="button" className="lang-btn" onClick={() => setLanguage('en')}>
          <span>English (EN)</span>
          <ChevronRight size={17} />
        </button>
        <button type="button" className="lang-btn" onClick={() => setLanguage('te')}>
          <span>తెలుగు (Telugu)</span>
          <ChevronRight size={17} />
        </button>
        <button type="button" className="lang-btn" onClick={() => setLanguage('hi')}>
          <span>हिन्दी (Hindi)</span>
          <ChevronRight size={17} />
        </button>
      </div>
    </div>
  );
}
