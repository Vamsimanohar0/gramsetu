import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ClipboardList,
  Edit3,
  FileText,
  Handshake,
  Hash,
  History,
  Info,
  Loader2,
  Lock,
  MapPin,
  Mic,
  Phone,
  RotateCcw,
  Send,
  ShieldCheck,
  Square,
  UploadCloud,
  User,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ComplaintMapPicker from '../components/ComplaintMapPicker';
import { apiRequest } from '../services/api';
import '../styles/complaint.css';
import '../styles/features.css';

const CATEGORIES = [
  'Road Damage',
  'Street Light',
  'Drainage Issue',
  'Water Supply',
  'Garbage Collection',
  'Public Safety',
  'Other',
];

export default function ComplaintPage() {
  const [villages, setVillages] = useState([]);
  const [villagesLoading, setVillagesLoading] = useState(true);
  const [villagesError, setVillagesError] = useState(false);

  const [privacyMode, setPrivacyMode] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [showConsentModal, setShowConsentModal] = useState(false);

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [villageId, setVillageId] = useState('');
  const [wardNo, setWardNo] = useState('');
  const [category, setCategory] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [confirmCheck, setConfirmCheck] = useState(false);

  const [selectedFiles, setSelectedFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [dragOver, setDragOver] = useState(false);

  const [isListening, setIsListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState('en-IN');
  const [voiceNotice, setVoiceNotice] = useState('');
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);
  const [locationSource, setLocationSource] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState('');
  const [submittedId, setSubmittedId] = useState('');

  const fileInputRef = useRef(null);
  const toastTimerRef = useRef(null);
  const recognitionRef = useRef(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  useEffect(() => {
    document.title = 'GRAMSETU - Register Complaint';
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore stop cleanup errors
        }
      }
    };
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest('/api/villages')
      .then((data) => {
        if (active) {
          setVillages(Array.isArray(data.villages) ? data.villages : []);
          setVillagesError(false);
        }
      })
      .catch(() => {
        if (active) setVillagesError(true);
      })
      .finally(() => {
        if (active) setVillagesLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const urls = selectedFiles.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [selectedFiles]);

  const showToast = (message, duration = 3000) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), duration);
  };

  const addFiles = (incoming) => {
    const validToAdd = [];
    let currentCount = selectedFiles.length;

    for (const file of incoming) {
      const isValidType =
        file.type.startsWith('image/') &&
        (file.type === 'image/jpeg' || file.type === 'image/jpg' || file.type === 'image/png');
      if (!isValidType) {
        showToast('Only JPG, JPEG, PNG images are allowed');
        continue;
      }
      if (currentCount < 6) {
        validToAdd.push(file);
        currentCount += 1;
      } else {
        showToast('Maximum 6 images allowed');
        break;
      }
    }

    if (validToAdd.length > 0) {
      setSelectedFiles((prev) => [...prev, ...validToAdd]);
    }
  };

  const removeFileAt = (idx) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSpeechClick = () => {
    if (!speechSupported) {
      setVoiceNotice('Voice input is not supported in this browser. Please type your description below.');
      return;
    }

    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        setIsListening(false);
      }
      return;
    }

    setVoiceNotice('');
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = voiceLang;

    recognition.onresult = (event) => {
      let transcriptChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        if (event.results[i].isFinal && event.results[i][0]) {
          transcriptChunk += `${event.results[i][0].transcript} `;
        }
      }
      const cleaned = transcriptChunk.trim();
      if (!cleaned) return;
      setDescription((prev) => {
        const next = prev ? `${prev.trim()} ${cleaned}` : cleaned;
        return next.slice(0, 1000);
      });
    };

    recognition.onerror = (event) => {
      console.error('GRAMSETU SPEECH ERROR:', event.error);
      setIsListening(false);
      setVoiceNotice(
        `Voice recognition error: ${event.error}. Please try again or type manually.`
      );
    };

    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };

    try {
      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
      setVoiceNotice(
        `Listening in ${voiceLang === 'te-IN' ? 'తెలుగు (te-IN)' : 'English (en-IN)'}... Click Stop when finished. Review before submitting.`
      );
    } catch (error) {
      console.error('GRAMSETU SPEECH START ERROR:', error);
      recognitionRef.current = null;
      setIsListening(false);
      setVoiceNotice(`Could not start microphone: ${error.message}`);
    }
  };

  const resetFormState = () => {
    setPrivacyMode('');
    setConsentAccepted(false);
    setShowConsentModal(false);
    setName('');
    setMobile('');
    setVillageId('');
    setWardNo('');
    setCategory('');
    setTitle('');
    setDescription('');
    setConfirmCheck(false);
    setSelectedFiles([]);
    setLatitude(null);
    setLongitude(null);
    setLocationSource(null);
    setVoiceNotice('');
  };

  useEffect(() => {
    if (!showConsentModal) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setConsentAccepted(false);
        setShowConsentModal(false);
        setPrivacyMode((prev) => (prev === 'CONSENT' ? '' : prev));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showConsentModal]);

  const handleSelectAnonymousMode = () => {
    setPrivacyMode('ANONYMOUS');
    setConsentAccepted(false);
    setShowConsentModal(false);
    setName('');
  };

  const handleSelectConsentMode = () => {
    if (privacyMode === 'CONSENT' && consentAccepted) {
      return;
    }
    setConsentAccepted(false);
    setShowConsentModal(true);
  };

  const handleCancelConsent = () => {
    setConsentAccepted(false);
    setShowConsentModal(false);
    setPrivacyMode((prev) => (prev === 'CONSENT' ? '' : prev));
  };

  const handleAgreeConsent = () => {
    setConsentAccepted(true);
    setPrivacyMode('CONSENT');
    setShowConsentModal(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!privacyMode) {
      showToast('Please choose Anonymous Complaint or Share My Details first');
      return;
    }

    if (privacyMode === 'CONSENT' && !consentAccepted) {
      setShowConsentModal(true);
      showToast('Please review and agree to the consent notice to share your details');
      return;
    }

    const trimmedName = name.trim();
    const trimmedMobile = mobile.trim();
    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();

    if (
      (privacyMode === 'CONSENT' && !trimmedName) ||
      !trimmedMobile ||
      !villageId ||
      !category ||
      !trimmedTitle ||
      !trimmedDesc
    ) {
      showToast('Please fill all required fields');
      return;
    }

    if (!/^\d{10}$/.test(trimmedMobile)) {
      showToast('Please enter a valid 10-digit mobile number');
      return;
    }

    if (!confirmCheck) {
      showToast('Please confirm that the information is accurate');
      return;
    }

    const formData = new FormData();
    formData.append('privacy_mode', privacyMode);
    formData.append('consent_accepted', privacyMode === 'CONSENT' && consentAccepted ? 'true' : 'false');
    if (privacyMode === 'CONSENT') {
      formData.append('name', trimmedName);
    }
    formData.append('mobile', trimmedMobile);
    formData.append('village_id', villageId);
    formData.append('ward_no', wardNo.trim());
    formData.append('category', category);
    formData.append('title', trimmedTitle);
    formData.append('description', trimmedDesc);
    if (latitude !== null && longitude !== null) {
      formData.append('latitude', String(latitude));
      formData.append('longitude', String(longitude));
      if (locationSource) {
        formData.append('location_source', locationSource);
      }
    }
    selectedFiles.forEach((file) => {
      formData.append('images[]', file);
    });

    setSubmitting(true);
    try {
      const result = await apiRequest('/api/complaints', {
        method: 'POST',
        body: formData,
        isFormData: true,
      });

      setSubmittedId(result.complaint_id);
      resetFormState();
      showToast('Complaint registered successfully!');
    } catch (err) {
      showToast(err.message || 'Error submitting complaint. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-complaint">
      <Navbar />

      <div className="gs-container">
        <section className="complaint-hero-wrap">
          <div className="banner">
            <video className="banner-video" autoPlay loop muted playsInline>
              <source src="/banner.mp4" type="video/mp4" />
            </video>
            <div className="banner-overlay" aria-hidden="true" />
            <div className="banner-content">
              <span className="form-badge">
                <FileText size={14} />
                <span>Register a Complaint</span>
              </span>
              <h1 className="raise">
                Raise Your Voice, <span className="accent">Improve Your Village</span>
              </h1>
              <p className="banner-sub">
                Choose your preferred privacy mode, describe the local issue, attach optional photos
                or map coordinates, and receive a tracking ID immediately.
              </p>
            </div>
          </div>
        </section>

        <div className="form-wrapper">
          <div className="form-container">
            <form id="complaintForm" className="complaint-form" onSubmit={handleSubmit} noValidate>
              {/* PRIVACY & PERSONAL INFORMATION */}
              <div className="form-card">
                <div className="card-header">
                  <span className="card-header-icon">
                    <ShieldCheck size={19} />
                  </span>
                  <h3>
                    Privacy &amp; Personal Information <span className="step-badge">Step 1</span>
                  </h3>
                </div>

                <div className="privacy-mode-grid" role="group" aria-label="Privacy mode selection">
                  <button
                    type="button"
                    id="anonymousModeBtn"
                    className={`privacy-mode-option${privacyMode === 'ANONYMOUS' ? ' active' : ''}`}
                    aria-pressed={privacyMode === 'ANONYMOUS'}
                    onClick={handleSelectAnonymousMode}
                  >
                    <span className="privacy-mode-title">
                      <UserX size={17} />
                      <span>Anonymous Complaint</span>
                    </span>
                    <span className="privacy-mode-desc">
                      Do not ask for your name. Your mobile number is stored privately for status
                      lookup and never shown to Panchayat officials.
                    </span>
                  </button>

                  <button
                    type="button"
                    id="consentModeBtn"
                    className={`privacy-mode-option${privacyMode === 'CONSENT' && consentAccepted ? ' active' : ''}`}
                    aria-pressed={privacyMode === 'CONSENT' && consentAccepted}
                    onClick={handleSelectConsentMode}
                  >
                    <span className="privacy-mode-title">
                      <Handshake size={17} />
                      <span>Share My Details</span>
                      <span className="privacy-mode-badge">Consent Mode</span>
                    </span>
                    <span className="privacy-mode-desc">
                      Review a quick consent notice before sharing your name and mobile number with
                      relevant Panchayat officials.
                    </span>
                  </button>
                </div>

                {!privacyMode && (
                  <div className="privacy-mode-prompt" role="status">
                    <Info size={17} style={{ flexShrink: 0, marginTop: '2px', color: '#174B38' }} />
                    <span>
                      Please choose either <strong>Anonymous Complaint</strong> or{' '}
                      <strong>Share My Details</strong> above before entering personal details.
                    </span>
                  </div>
                )}

                {privacyMode === 'ANONYMOUS' && (
                  <div className="privacy-mode-banner anonymous" role="status">
                    <ShieldCheck size={17} style={{ flexShrink: 0, marginTop: '2px' }} />
                    <span>
                      <strong>Anonymous Complaint active:</strong> Your name is not required, and
                      your mobile number will never appear in Admin or Panchayat dashboards.
                    </span>
                  </div>
                )}

                {privacyMode === 'CONSENT' && consentAccepted && (
                  <div className="privacy-mode-banner consent" role="status">
                    <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: '2px' }} />
                    <span>
                      <strong>Consent accepted:</strong> Your name and mobile number will be visible
                      to relevant Panchayat officials so they can contact you regarding your
                      complaint.
                    </span>
                  </div>
                )}

                <div className="form-grid">
                  {privacyMode === 'CONSENT' && consentAccepted && (
                    <div className="input-group">
                      <label htmlFor="fullName">
                        <User size={15} /> Full Name
                      </label>
                      <input
                        type="text"
                        id="fullName"
                        name="name"
                        placeholder="e.g. Lakshmi Devi"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                      />
                    </div>
                  )}

                  {(privacyMode === 'ANONYMOUS' || (privacyMode === 'CONSENT' && consentAccepted)) && (
                    <div className="input-group">
                      <label htmlFor="mobile">
                        <Phone size={15} /> Mobile Number
                      </label>
                      <input
                        type="tel"
                        id="mobile"
                        name="mobile"
                        placeholder="10-digit number"
                        pattern="[0-9]{10}"
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        required
                      />
                      {privacyMode === 'ANONYMOUS' && (
                        <p className="field-privacy-hint">
                          Used only so you can find and track your complaint later; hidden from
                          officials.
                        </p>
                      )}
                    </div>
                  )}

                  <div className="input-group">
                    <label htmlFor="village_id">
                      <MapPin size={15} /> Village Name
                    </label>
                    <select
                      id="village_id"
                      name="village_id"
                      value={villageId}
                      onChange={(e) => setVillageId(e.target.value)}
                      required
                    >
                      <option value="" disabled>
                        Select your village
                      </option>
                      {villagesLoading && (
                        <option value="" disabled>
                          Loading villages...
                        </option>
                      )}
                      {villagesError && (
                        <option value="" disabled>
                          Database connection error
                        </option>
                      )}
                      {!villagesLoading && !villagesError && villages.length === 0 && (
                        <option value="" disabled>
                          No villages available
                        </option>
                      )}
                      {villages.map((v) => {
                        const display = v.panchayath_name
                          ? `${v.village_name} (${v.panchayath_name})`
                          : v.village_name;
                        return (
                          <option key={v.id} value={v.id}>
                            {display}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div className="input-group">
                    <label htmlFor="ward">
                      <Hash size={15} /> Ward Number{' '}
                      <span className="optional">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      id="ward"
                      name="ward_no"
                      placeholder="e.g. 7"
                      value={wardNo}
                      onChange={(e) => setWardNo(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* COMPLAINT DETAILS SECTION */}
              <div className="form-card">
                <div className="card-header">
                  <span className="card-header-icon">
                    <ClipboardList size={19} />
                  </span>
                  <h3>
                    Complaint Details <span className="step-badge">Step 2</span>
                  </h3>
                </div>
                <div className="form-grid">
                  <div className="input-group">
                    <label htmlFor="category">Complaint Category</label>
                    <select
                      id="category"
                      name="category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      required
                    >
                      <option value="" disabled>
                        Select Category
                      </option>
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="input-group">
                    <label htmlFor="title">Complaint Title</label>
                    <input
                      type="text"
                      id="title"
                      name="title"
                      placeholder="Short summary, e.g. Streetlight not working"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="input-group full-width">
                  <div className="microphone-row">
                    <label htmlFor="description">
                      <Edit3 size={15} /> Detailed Description
                    </label>
                    <div className="voice-controls">
                      <select
                        id="voiceLanguageSelect"
                        className="voice-lang-select"
                        value={voiceLang}
                        disabled={!speechSupported || isListening}
                        onChange={(e) => setVoiceLang(e.target.value)}
                        aria-label="Voice input language"
                      >
                        <option value="en-IN">English (India)</option>
                        <option value="te-IN">తెలుగు (Telugu)</option>
                      </select>
                      <button
                        type="button"
                        id="micSpeechBtn"
                        className={`mic-button${isListening ? ' listening' : ''}`}
                        disabled={!speechSupported}
                        style={{ opacity: speechSupported ? 1 : 0.5 }}
                        title={!speechSupported ? 'Speech not supported in this browser' : undefined}
                        onClick={handleSpeechClick}
                      >
                        {isListening ? <Square size={14} /> : <Mic size={15} />}
                        <span>{isListening ? 'Stop Listening' : 'Speak'}</span>
                      </button>
                    </div>
                  </div>
                  {!speechSupported && (
                    <p className="voice-hint warning">
                      Voice dictation is unavailable in this browser. You can type your complaint
                      directly below.
                    </p>
                  )}
                  {voiceNotice && <p className="voice-hint">{voiceNotice}</p>}
                  <textarea
                    id="description"
                    rows={4}
                    maxLength={1000}
                    name="description"
                    placeholder="Describe the issue, its exact location, and how long it has been a problem..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    required
                  />
                  <div className="char-counter">
                    <span id="charCount">{description.length}</span> / 1000 Characters
                  </div>
                </div>
              </div>

              {/* OPTIONAL MAP LOCATION SECTION */}
              <div className="form-card">
                <div className="card-header">
                  <span className="card-header-icon">
                    <MapPin size={19} />
                  </span>
                  <h3>
                    Pin Issue Location{' '}
                    <span className="step-badge optional-badge">Optional</span>
                  </h3>
                </div>
                <ComplaintMapPicker
                  latitude={latitude}
                  longitude={longitude}
                  locationSource={locationSource}
                  onChange={({ latitude: lat, longitude: lng, locationSource: src }) => {
                    setLatitude(lat);
                    setLongitude(lng);
                    setLocationSource(src);
                  }}
                />
              </div>

              {/* EVIDENCE UPLOAD SECTION */}
              <div className="form-card">
                <div className="card-header">
                  <span className="card-header-icon">
                    <Camera size={19} />
                  </span>
                  <h3>
                    Upload Evidence{' '}
                    <span className="step-badge optional-badge">Optional but helpful</span>
                  </h3>
                </div>
                <div
                  id="dropzone"
                  className={`upload-area${dragOver ? ' drag-over' : ''}`}
                  onClick={() => fileInputRef.current?.click()}
                  onDragEnter={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    if (e.dataTransfer?.files) {
                      addFiles(Array.from(e.dataTransfer.files));
                    }
                  }}
                >
                  <div className="upload-icon">
                    <UploadCloud size={22} />
                  </div>
                  <div className="upload-text">Drag &amp; Drop Photos</div>
                  <small className="upload-hint">Upload up to 6 JPG, JPEG, or PNG images</small>
                  <button
                    type="button"
                    id="browseFilesBtn"
                    className="browse-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      fileInputRef.current?.click();
                    }}
                  >
                    Browse Files
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    id="fileInput"
                    accept="image/jpeg,image/jpg,image/png"
                    multiple
                    hidden
                    onChange={(e) => {
                      addFiles(Array.from(e.target.files || []));
                      e.target.value = '';
                    }}
                  />
                </div>
                <div id="previewContainer" className="preview-list">
                  {previews.map((src, idx) => (
                    <div key={src} className="preview-item">
                      <img src={src} alt={`Evidence preview ${idx + 1}`} className="preview-img" />
                      <button
                        type="button"
                        className="remove-preview"
                        aria-label={`Remove evidence photo ${idx + 1}`}
                        onClick={() => removeFileAt(idx)}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* SUBMIT SECTION */}
              <div className="form-card">
                <div className="card-header">
                  <span className="card-header-icon">
                    <CheckCircle2 size={19} />
                  </span>
                  <h3>Review &amp; Submit</h3>
                </div>
                <div className="confirm-row">
                  <input
                    type="checkbox"
                    id="confirmCheck"
                    checked={confirmCheck}
                    onChange={(e) => setConfirmCheck(e.target.checked)}
                    required
                  />
                  <label htmlFor="confirmCheck">
                    I confirm that the information provided is accurate.
                  </label>
                </div>
                <div className="action-buttons">
                  <button type="submit" className="btn-submit" disabled={submitting}>
                    {submitting ? <Loader2 size={17} className="gs-spin" /> : <Send size={17} />}
                    <span>{submitting ? 'Submitting...' : 'Register Complaint'}</span>
                  </button>
                  <button
                    type="button"
                    id="resetFormBtn"
                    className="btn-reset"
                    onClick={() => {
                      resetFormState();
                      showToast('Form has been reset', 1800);
                    }}
                  >
                    <RotateCcw size={16} />
                    <span>Reset Form</span>
                  </button>
                </div>
              </div>
            </form>

            {/* PORTAL CAPABILITY STRIP */}
            <div className="stats-panel">
              <div className="stat-item">
                <Lock size={16} />
                <span>Anonymous or Consent Privacy</span>
              </div>
              <div className="stat-item">
                <History size={16} />
                <span>End-to-End Status History</span>
              </div>
              <div className="stat-item">
                <CheckCircle2 size={16} />
                <span>Direct Panchayat Review</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CONSENT MODAL */}
      {showConsentModal && (
        <div
          id="consentModal"
          className="success-modal"
          style={{ display: 'flex' }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="consentModalTitle"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              handleCancelConsent();
            }
          }}
        >
          <div className="success-modal-content consent-modal-content">
            <div className="consent-modal-header">
              <h2 id="consentModalTitle">
                <UserCheck size={20} />
                <span>Share My Details</span>
              </h2>
              <button
                type="button"
                className="consent-modal-close"
                aria-label="Close consent notice"
                onClick={handleCancelConsent}
              >
                <X size={16} />
              </button>
            </div>
            <div className="consent-modal-body">
              Your name and mobile number will be visible to the relevant Panchayat officials so
              they can contact you regarding your complaint.
            </div>
            <div className="consent-modal-actions">
              <button
                type="button"
                id="cancelConsentBtn"
                className="btn-secondary-modal"
                onClick={handleCancelConsent}
              >
                Cancel
              </button>
              <button
                type="button"
                id="agreeConsentBtn"
                className="btn-primary-modal"
                onClick={handleAgreeConsent}
              >
                I Agree
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUCCESS MODAL */}
      <div
        id="successModal"
        className="success-modal"
        style={{ display: submittedId ? 'flex' : 'none' }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="successModalTitle"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            setSubmittedId('');
          }
        }}
      >
        <div className="success-modal-content">
          <div className="success-icon" aria-hidden="true">
            <CheckCircle2 size={30} />
          </div>
          <h2 id="successModalTitle">Complaint Registered Successfully!</h2>
          <p>Your complaint has been submitted to the Panchayat.</p>
          <div className="complaint-id-box">
            <FileText size={18} />
            <span id="complaintIdDisplay">{submittedId}</span>
          </div>
          <button
            type="button"
            id="closeSuccessModal"
            className="btn-primary-modal"
            onClick={() => {
              setSubmittedId('');
              showToast('Thank you for raising your voice!', 2000);
            }}
          >
            Submit Another Complaint
          </button>
        </div>
      </div>

      {toast && (
        <div className="toast-msg" role="status" aria-live="polite">
          {toast}
        </div>
      )}

      <Footer />
    </div>
  );
}
