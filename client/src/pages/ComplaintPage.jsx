import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Edit3,
  FileText,
  Handshake,
  Hash,
  Info,
  Landmark,
  Loader2,
  MapPin,
  Mic,
  Phone,
  RotateCcw,
  Send,
  ShieldCheck,
  Square,
  Upload,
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

const FORM_STEPS = [
  {
    id: 1,
    title: 'Complaint Information',
    shortTitle: 'Details',
    desc: 'Category, title & description',
    panelTitle: 'Describe Your Complaint',
    panelSub: 'Select a category and clearly explain the civic issue affecting your area.',
  },
  {
    id: 2,
    title: 'Location Details',
    shortTitle: 'Location',
    desc: 'Village, ward & optional map pin',
    panelTitle: 'Where Is the Issue Located?',
    panelSub: 'Choose your village and optionally drop a location pin for Panchayat inspection.',
  },
  {
    id: 3,
    title: 'Supporting Evidence',
    shortTitle: 'Evidence',
    desc: 'Optional photos of the issue',
    panelTitle: 'Attach Supporting Photos',
    panelSub: 'Upload clear JPG or PNG photos to help officials inspect and resolve faster.',
  },
  {
    id: 4,
    title: 'Citizen Information & Privacy',
    shortTitle: 'Privacy',
    desc: 'Anonymous or consent mode',
    panelTitle: 'Privacy & Contact Details',
    panelSub: 'Decide whether to file anonymously or share your name and contact details.',
  },
  {
    id: 5,
    title: 'Review & Submit',
    shortTitle: 'Review',
    desc: 'Verify entries & register',
    panelTitle: 'Review & Submit Complaint',
    panelSub: 'Check all entered details below before sending your complaint to the Panchayat.',
  },
];

export default function ComplaintPage() {
  const [currentStep, setCurrentStep] = useState(1);
  const [completedSteps, setCompletedSteps] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});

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
  const panelTopRef = useRef(null);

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

  const showToast = (message, duration = 3000) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), duration);
  };

  const clearFieldError = (key) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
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
      clearFieldError('description');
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
    setCurrentStep(1);
    setCompletedSteps([]);
    setFieldErrors({});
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

  const handleSelectAnonymousMode = () => {
    setPrivacyMode('ANONYMOUS');
    setConsentAccepted(false);
    setShowConsentModal(false);
    setName('');
    clearFieldError('privacy_mode');
    clearFieldError('name');
  };

  const handleSelectConsentMode = () => {
    clearFieldError('privacy_mode');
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
    clearFieldError('privacy_mode');
  };

  const validateStep = (stepNumber) => {
    const errors = {};
    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();
    const trimmedWard = wardNo.trim();
    const trimmedName = name.trim();
    const trimmedMobile = mobile.trim();

    if (stepNumber === 1) {
      if (!category) errors.category = 'Please select a complaint category';
      if (!trimmedTitle) {
        errors.title = 'Please enter a complaint title';
      } else if (trimmedTitle.length > 255) {
        errors.title = 'Complaint title must be 255 characters or fewer';
      }
      if (!trimmedDesc) {
        errors.description = 'Please enter a detailed description';
      } else if (trimmedDesc.length > 1000) {
        errors.description = 'Description must be 1000 characters or fewer';
      }
    }

    if (stepNumber === 2) {
      if (!villageId) errors.village_id = 'Please select your village';
      if (trimmedWard.length > 20) {
        errors.ward_no = 'Ward number must be 20 characters or fewer';
      }
    }

    if (stepNumber === 4) {
      if (!privacyMode) {
        errors.privacy_mode = 'Please choose Anonymous Complaint or Share My Details';
      } else if (privacyMode === 'CONSENT' && !consentAccepted) {
        errors.privacy_mode = 'Please accept the consent notice before sharing personal details';
      }

      if (privacyMode === 'CONSENT' && consentAccepted) {
        if (!trimmedName) {
          errors.name = 'Please enter your full name';
        } else if (trimmedName.length > 100) {
          errors.name = 'Full name must be 100 characters or fewer';
        }
      }

      if (privacyMode === 'ANONYMOUS' || (privacyMode === 'CONSENT' && consentAccepted)) {
        if (!trimmedMobile) {
          errors.mobile = 'Please enter your 10-digit mobile number';
        } else if (!/^\d{10}$/.test(trimmedMobile)) {
          errors.mobile = 'Please enter a valid 10-digit mobile number';
        }
      }
    }

    if (stepNumber === 5) {
      if (!confirmCheck) {
        errors.confirmCheck = 'Please confirm that the information provided is accurate';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const scrollPanelIntoView = () => {
    panelTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleContinue = () => {
    if (!validateStep(currentStep)) {
      if (currentStep === 4 && privacyMode === 'CONSENT' && !consentAccepted) {
        setShowConsentModal(true);
      }
      showToast('Please fix the highlighted fields to continue');
      return;
    }

    setCompletedSteps((prev) => (prev.includes(currentStep) ? prev : [...prev, currentStep]));
    setCurrentStep((prev) => Math.min(FORM_STEPS.length, prev + 1));
    scrollPanelIntoView();
  };

  const handleBack = () => {
    setFieldErrors({});
    setCurrentStep((prev) => Math.max(1, prev - 1));
    scrollPanelIntoView();
  };

  const handleJumpToStep = (targetStep) => {
    if (targetStep === currentStep) return;
    if (targetStep < currentStep || completedSteps.includes(targetStep)) {
      setFieldErrors({});
      setCurrentStep(targetStep);
      scrollPanelIntoView();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (currentStep < FORM_STEPS.length) {
      handleContinue();
      return;
    }

    for (const reqStep of [1, 2, 4]) {
      if (!validateStep(reqStep)) {
        setCurrentStep(reqStep);
        scrollPanelIntoView();
        showToast('Please review and complete the highlighted step');
        return;
      }
    }

    if (!validateStep(5)) {
      showToast('Please confirm that the information is accurate');
      return;
    }

    const trimmedName = name.trim();
    const trimmedMobile = mobile.trim();
    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();

    const formData = new FormData();
    formData.append('privacy_mode', privacyMode);
    formData.append(
      'consent_accepted',
      privacyMode === 'CONSENT' && consentAccepted ? 'true' : 'false'
    );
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

  const activeStepMeta = FORM_STEPS[currentStep - 1];
  const selectedVillageObj = villages.find((v) => String(v.id) === String(villageId));
  const selectedVillageDisplay = selectedVillageObj
    ? selectedVillageObj.panchayath_name
      ? `${selectedVillageObj.village_name} (${selectedVillageObj.panchayath_name})`
      : selectedVillageObj.village_name
    : 'Not selected';

  return (
    <div className="page-complaint">
      <Navbar />

      <main className="complaint-shell-wrap">
        <div className="gs-container">
          <div className="complaint-split-frame">
            {/* LEFT GREEN STEPPER PANEL */}
            <aside className="complaint-side-panel" aria-label="Registration steps">
              <div className="complaint-side-decor" aria-hidden="true" />
              <div className="complaint-side-inner">
                <div className="complaint-side-brand">
                  <span className="complaint-side-mark">
                    <Landmark size={20} />
                  </span>
                  <span>GramSetu Civic Portal</span>
                </div>

                <div className="complaint-side-pill">
                  <ShieldCheck size={14} />
                  <span>Direct Panchayat Grievance Filing</span>
                </div>

                <h1 className="complaint-side-title">
                  Raise Your Voice.
                  <br />
                  Improve Your Village.
                </h1>
                <p className="complaint-side-desc">
                  Complete these quick steps to file your civic complaint, protect your identity as
                  chosen, and get a tracking ID immediately.
                </p>

                <ol className="complaint-step-cards" aria-label="Form progress">
                  {FORM_STEPS.map((step) => {
                    const isCurrent = step.id === currentStep;
                    const isCompleted = completedSteps.includes(step.id) && step.id !== currentStep;
                    const canJump = step.id < currentStep || completedSteps.includes(step.id);

                    return (
                      <li key={step.id}>
                        <button
                          type="button"
                          className={`complaint-step-card${isCurrent ? ' active' : ''}${isCompleted ? ' completed' : ''}`}
                          disabled={!canJump && !isCurrent}
                          aria-current={isCurrent ? 'step' : undefined}
                          onClick={() => handleJumpToStep(step.id)}
                        >
                          <span className="complaint-step-num" aria-hidden="true">
                            {isCompleted ? <Check size={14} strokeWidth={2.8} /> : step.id}
                          </span>
                          <span className="complaint-step-text">
                            <strong>{step.title}</strong>
                            <small>{step.desc}</small>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </aside>

            {/* RIGHT MODULAR FORM PANEL */}
            <section className="complaint-form-panel" ref={panelTopRef}>
              <div className="complaint-panel-head">
                <div className="complaint-panel-meta">
                  <span className="complaint-step-counter">
                    Step {currentStep} of {FORM_STEPS.length}
                  </span>
                  <div className="complaint-progress-bar" aria-hidden="true">
                    <span style={{ width: `${(currentStep / FORM_STEPS.length) * 100}%` }} />
                  </div>
                </div>
                <h2 className="complaint-panel-title">{activeStepMeta.panelTitle}</h2>
                <p className="complaint-panel-sub">{activeStepMeta.panelSub}</p>
              </div>

              <form id="complaintForm" className="complaint-form" onSubmit={handleSubmit} noValidate>
                {/* STEP 1: COMPLAINT INFORMATION */}
                {currentStep === 1 && (
                  <div className="complaint-step-body">
                    <div className="form-grid">
                      <div className="input-group">
                        <label htmlFor="category">
                          <FileText size={15} /> Complaint Category
                        </label>
                        <select
                          id="category"
                          name="category"
                          value={category}
                          aria-invalid={Boolean(fieldErrors.category)}
                          onChange={(e) => {
                            setCategory(e.target.value);
                            clearFieldError('category');
                          }}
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
                        {fieldErrors.category && (
                          <p className="field-error" role="alert">
                            <AlertCircle size={14} />
                            <span>{fieldErrors.category}</span>
                          </p>
                        )}
                      </div>

                      <div className="input-group">
                        <label htmlFor="title">
                          <Edit3 size={15} /> Complaint Title
                        </label>
                        <input
                          type="text"
                          id="title"
                          name="title"
                          placeholder="Short summary, e.g. Streetlight not working"
                          value={title}
                          aria-invalid={Boolean(fieldErrors.title)}
                          onChange={(e) => {
                            setTitle(e.target.value);
                            clearFieldError('title');
                          }}
                          required
                        />
                        {fieldErrors.title && (
                          <p className="field-error" role="alert">
                            <AlertCircle size={14} />
                            <span>{fieldErrors.title}</span>
                          </p>
                        )}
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
                          Voice dictation is unavailable in this browser. You can type your
                          complaint directly below.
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
                        aria-invalid={Boolean(fieldErrors.description)}
                        onChange={(e) => {
                          setDescription(e.target.value);
                          clearFieldError('description');
                        }}
                        required
                      />
                      <div className="desc-meta-row">
                        {fieldErrors.description ? (
                          <p className="field-error" role="alert">
                            <AlertCircle size={14} />
                            <span>{fieldErrors.description}</span>
                          </p>
                        ) : (
                          <span />
                        )}
                        <div className="char-counter">
                          <span id="charCount">{description.length}</span> / 1000 Characters
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 2: LOCATION DETAILS */}
                {currentStep === 2 && (
                  <div className="complaint-step-body">
                    <div className="form-grid">
                      <div className="input-group">
                        <label htmlFor="village_id">
                          <MapPin size={15} /> Village Name
                        </label>
                        <select
                          id="village_id"
                          name="village_id"
                          value={villageId}
                          aria-invalid={Boolean(fieldErrors.village_id)}
                          onChange={(e) => {
                            setVillageId(e.target.value);
                            clearFieldError('village_id');
                          }}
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
                        {fieldErrors.village_id && (
                          <p className="field-error" role="alert">
                            <AlertCircle size={14} />
                            <span>{fieldErrors.village_id}</span>
                          </p>
                        )}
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
                          aria-invalid={Boolean(fieldErrors.ward_no)}
                          onChange={(e) => {
                            setWardNo(e.target.value);
                            clearFieldError('ward_no');
                          }}
                        />
                        {fieldErrors.ward_no && (
                          <p className="field-error" role="alert">
                            <AlertCircle size={14} />
                            <span>{fieldErrors.ward_no}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="step-subsection">
                      <div className="step-subsection-head">
                        <MapPin size={16} />
                        <span>Pin Issue Location</span>
                        <span className="step-badge optional-badge">Optional</span>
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
                  </div>
                )}

                {/* STEP 3: SUPPORTING EVIDENCE */}
                {currentStep === 3 && (
                  <div className="complaint-step-body">
                    <div className="step-subsection-head" style={{ marginBottom: '12px' }}>
                      <Camera size={16} />
                      <span>Photo Evidence</span>
                      <span className="step-badge optional-badge">Optional · Up to 6 images</span>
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
                        <Upload size={22} />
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
                )}

                {/* STEP 4: CITIZEN INFORMATION & PRIVACY */}
                {currentStep === 4 && (
                  <div className="complaint-step-body">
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
                          Do not ask for your name. Your mobile number is stored privately for
                          status lookup and never shown to Panchayat officials.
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
                          Review a quick consent notice before sharing your name and mobile number
                          with relevant Panchayat officials.
                        </span>
                      </button>
                    </div>

                    {fieldErrors.privacy_mode && (
                      <p className="field-error" role="alert" style={{ marginBottom: '12px' }}>
                        <AlertCircle size={14} />
                        <span>{fieldErrors.privacy_mode}</span>
                      </p>
                    )}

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
                          <strong>Anonymous Complaint active:</strong> Your name is not required,
                          and your mobile number will never appear in Admin or Panchayat dashboards.
                        </span>
                      </div>
                    )}

                    {privacyMode === 'CONSENT' && consentAccepted && (
                      <div className="privacy-mode-banner consent" role="status">
                        <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: '2px' }} />
                        <span>
                          <strong>Consent accepted:</strong> Your name and mobile number will be
                          visible to relevant Panchayat officials so they can contact you regarding
                          your complaint.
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
                            aria-invalid={Boolean(fieldErrors.name)}
                            onChange={(e) => {
                              setName(e.target.value);
                              clearFieldError('name');
                            }}
                            required
                          />
                          {fieldErrors.name && (
                            <p className="field-error" role="alert">
                              <AlertCircle size={14} />
                              <span>{fieldErrors.name}</span>
                            </p>
                          )}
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
                            aria-invalid={Boolean(fieldErrors.mobile)}
                            onChange={(e) => {
                              setMobile(e.target.value);
                              clearFieldError('mobile');
                            }}
                            required
                          />
                          {fieldErrors.mobile && (
                            <p className="field-error" role="alert">
                              <AlertCircle size={14} />
                              <span>{fieldErrors.mobile}</span>
                            </p>
                          )}
                          {privacyMode === 'ANONYMOUS' && (
                            <p className="field-privacy-hint">
                              Used only so you can find and track your complaint later; hidden from
                              officials.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* STEP 5: REVIEW & SUBMIT */}
                {currentStep === 5 && (
                  <div className="complaint-step-body">
                    <div className="review-grid">
                      <div className="review-card">
                        <div className="review-card-head">
                          <h4>
                            <FileText size={15} /> Complaint Information
                          </h4>
                          <button
                            type="button"
                            className="review-edit-btn"
                            onClick={() => handleJumpToStep(1)}
                          >
                            Edit
                          </button>
                        </div>
                        <dl className="review-dl">
                          <div>
                            <dt>Category</dt>
                            <dd>{category || 'Not selected'}</dd>
                          </div>
                          <div>
                            <dt>Title</dt>
                            <dd>{title.trim() || 'Not provided'}</dd>
                          </div>
                          <div className="full">
                            <dt>Description</dt>
                            <dd>{description.trim() || 'Not provided'}</dd>
                          </div>
                        </dl>
                      </div>

                      <div className="review-card">
                        <div className="review-card-head">
                          <h4>
                            <MapPin size={15} /> Location Details
                          </h4>
                          <button
                            type="button"
                            className="review-edit-btn"
                            onClick={() => handleJumpToStep(2)}
                          >
                            Edit
                          </button>
                        </div>
                        <dl className="review-dl">
                          <div>
                            <dt>Village</dt>
                            <dd>{selectedVillageDisplay}</dd>
                          </div>
                          <div>
                            <dt>Ward Number</dt>
                            <dd>{wardNo.trim() || 'Not provided'}</dd>
                          </div>
                          <div className="full">
                            <dt>Map Pin</dt>
                            <dd>
                              {latitude !== null && longitude !== null
                                ? `${Number(latitude).toFixed(5)}, ${Number(longitude).toFixed(5)} (${locationSource || 'pinned'})`
                                : 'No map pin attached'}
                            </dd>
                          </div>
                        </dl>
                      </div>

                      <div className="review-card">
                        <div className="review-card-head">
                          <h4>
                            <Camera size={15} /> Supporting Evidence
                          </h4>
                          <button
                            type="button"
                            className="review-edit-btn"
                            onClick={() => handleJumpToStep(3)}
                          >
                            Edit
                          </button>
                        </div>
                        <p className="review-note">
                          {selectedFiles.length > 0
                            ? `${selectedFiles.length} image${selectedFiles.length > 1 ? 's' : ''} attached ready for upload.`
                            : 'No photos attached (optional).'}
                        </p>
                      </div>

                      <div className="review-card">
                        <div className="review-card-head">
                          <h4>
                            <ShieldCheck size={15} /> Citizen &amp; Privacy Mode
                          </h4>
                          <button
                            type="button"
                            className="review-edit-btn"
                            onClick={() => handleJumpToStep(4)}
                          >
                            Edit
                          </button>
                        </div>
                        <dl className="review-dl">
                          <div>
                            <dt>Privacy Mode</dt>
                            <dd>
                              {privacyMode === 'ANONYMOUS'
                                ? 'Anonymous Complaint'
                                : privacyMode === 'CONSENT'
                                  ? 'Share My Details (Consent)'
                                  : 'Not selected'}
                            </dd>
                          </div>
                          <div>
                            <dt>Identity Shown to Panchayat</dt>
                            <dd>
                              {privacyMode === 'ANONYMOUS'
                                ? 'Anonymous Citizen'
                                : name.trim() || 'Not provided'}
                            </dd>
                          </div>
                          <div className="full">
                            <dt>Registered Mobile</dt>
                            <dd>
                              {privacyMode === 'ANONYMOUS'
                                ? `${mobile.trim()} (kept private for lookup only; hidden from officials)`
                                : mobile.trim() || 'Not provided'}
                            </dd>
                          </div>
                        </dl>
                      </div>
                    </div>

                    <div className="confirm-row" style={{ marginTop: '18px' }}>
                      <input
                        type="checkbox"
                        id="confirmCheck"
                        checked={confirmCheck}
                        onChange={(e) => {
                          setConfirmCheck(e.target.checked);
                          clearFieldError('confirmCheck');
                        }}
                        required
                      />
                      <label htmlFor="confirmCheck">
                        I confirm that the information provided is accurate.
                      </label>
                    </div>
                    {fieldErrors.confirmCheck && (
                      <p className="field-error" role="alert" style={{ marginTop: '-10px', marginBottom: '12px' }}>
                        <AlertCircle size={14} />
                        <span>{fieldErrors.confirmCheck}</span>
                      </p>
                    )}
                  </div>
                )}

                {/* STEP NAVIGATION & ACTION BAR */}
                <div className="complaint-nav-bar">
                  <div className="complaint-nav-left">
                    {currentStep > 1 && (
                      <button
                        type="button"
                        id="stepBackBtn"
                        className="btn-reset"
                        onClick={handleBack}
                        disabled={submitting}
                      >
                        <ArrowLeft size={16} />
                        <span>Back</span>
                      </button>
                    )}
                    <button
                      type="button"
                      id="resetFormBtn"
                      className="btn-ghost-reset"
                      onClick={() => {
                        resetFormState();
                        showToast('Form has been reset', 1800);
                      }}
                      disabled={submitting}
                    >
                      <RotateCcw size={15} />
                      <span>Reset Form</span>
                    </button>
                  </div>

                  <div className="complaint-nav-right">
                    {currentStep < FORM_STEPS.length ? (
                      <button
                        type="button"
                        id="stepContinueBtn"
                        className="btn-submit"
                        onClick={handleContinue}
                      >
                        <span>Continue</span>
                        <ArrowRight size={16} />
                      </button>
                    ) : (
                      <button type="submit" className="btn-submit" disabled={submitting}>
                        {submitting ? (
                          <Loader2 size={17} className="gs-spin" />
                        ) : (
                          <Send size={17} />
                        )}
                        <span>{submitting ? 'Submitting...' : 'Submit Complaint'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </form>
            </section>
          </div>
        </div>
      </main>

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
