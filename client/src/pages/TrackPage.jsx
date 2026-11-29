import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Circle,
  CircleHelp,
  Clock,
  Edit3,
  FileText,
  Hash,
  Images,
  Landmark,
  Loader2,
  Mic,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Star,
  ThumbsUp,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { apiRequest, resolveUploadUrl } from '../services/api';
import { getStatusDisplayMeta, isVoteEligibleStatus } from '../utils/statusProgress';
import '../styles/track.css';
import '../styles/features.css';

const AUTO_REFRESH_INTERVAL_MS = 30000;

function dedupeStatusUpdates(list = []) {
  const seen = new Set();
  const result = [];
  for (const item of list) {
    const key =
      item?.id !== undefined && item?.id !== null
        ? `id:${item.id}`
        : `txt:${item?.status || ''}|${item?.updated_at || ''}|${item?.remarks || ''}`;
    if (!seen.has(key)) {
      seen.add(key);
      result.push(item);
    }
  }
  return result;
}

export default function TrackPage() {
  const [searchParams] = useSearchParams();
  const [complaintId, setComplaintId] = useState(searchParams.get('id') || '');
  const [mobile, setMobile] = useState('');
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [trackError, setTrackError] = useState('');
  const [tracked, setTracked] = useState(null);
  const [activeTarget, setActiveTarget] = useState(null);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);
  const [refreshError, setRefreshError] = useState('');
  const [pollingPaused, setPollingPaused] = useState(false);

  const [searchMobile, setSearchMobile] = useState('');
  const [lookupResults, setLookupResults] = useState(null);
  const [lookupError, setLookupError] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);

  const [rating, setRating] = useState(5);
  const [feedbackText, setFeedbackText] = useState('');
  const [resolutionConfirmed, setResolutionConfirmed] = useState(true);
  const [feedbackEditing, setFeedbackEditing] = useState(false);
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState({ type: '', text: '' });

  const [voteSubmitting, setVoteSubmitting] = useState(false);
  const [voteNotice, setVoteNotice] = useState({ type: '', text: '' });

  const complaintInputRef = useRef(null);
  const mobileInputRef = useRef(null);
  const inFlightRef = useRef(false);
  const abortControllerRef = useRef(null);
  const feedbackEditingRef = useRef(false);
  const lastUpdatedAtRef = useRef(null);

  useEffect(() => {
    feedbackEditingRef.current = feedbackEditing;
  }, [feedbackEditing]);

  useEffect(() => {
    document.title = 'GRAMSETU - Track Complaint';
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const fetchTrackedComplaint = useCallback(
    async ({ idTrimmed, mobileTrimmed, silent = false }) => {
      if (!idTrimmed || !mobileTrimmed) return;
      if (silent && inFlightRef.current) return;

      if (!silent) {
        abortControllerRef.current?.abort();
        setLoading(true);
        setTracked(null);
        setNotFound(false);
        setTrackError('');
        setFeedbackNotice({ type: '', text: '' });
        setVoteNotice({ type: '', text: '' });
        setRefreshError('');
        setPollingPaused(false);
      } else {
        setIsRefreshing(true);
      }

      inFlightRef.current = true;
      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const data = await apiRequest('/api/complaints/track', {
          method: 'POST',
          body: { complaint_id: idTrimmed, mobile: mobileTrimmed },
          signal: controller.signal,
        });

        if (data.status === 'success' && data.complaint) {
          const dedupedData = {
            ...data,
            updates: dedupeStatusUpdates(Array.isArray(data.updates) ? data.updates : []),
          };
          setTracked(dedupedData);
          const now = new Date();
          setLastUpdatedAt(now);
          lastUpdatedAtRef.current = now;
          setRefreshError('');
          setPollingPaused(false);
          setActiveTarget((prev) =>
            prev && prev.complaintId === idTrimmed && prev.mobile === mobileTrimmed
              ? prev
              : { complaintId: idTrimmed, mobile: mobileTrimmed }
          );

          if (!silent || !feedbackEditingRef.current) {
            if (data.feedback) {
              setRating(data.feedback.rating || 5);
              setFeedbackText(data.feedback.comment || '');
              setResolutionConfirmed(Boolean(data.feedback.resolution_confirmed));
              if (!silent) setFeedbackEditing(false);
            } else if (!silent) {
              setRating(5);
              setFeedbackText('');
              setResolutionConfirmed(true);
              setFeedbackEditing(data.complaint.status === 'Resolved');
            }
          }
        } else if (!silent) {
          setActiveTarget(null);
          setNotFound(true);
        }
      } catch (err) {
        if (err?.name === 'AbortError') return;

        if (!silent) {
          if (err.status === 404) {
            setActiveTarget(null);
            setNotFound(true);
          } else {
            setActiveTarget(null);
            setTrackError(
              err.message || 'Unable to fetch complaint details right now. Please try again shortly.'
            );
          }
        } else {
          if (err.status === 429) {
            setPollingPaused(true);
            setRefreshError('Auto-refresh paused temporarily due to request limit. Click Refresh shortly.');
          } else {
            setRefreshError(
              `Unable to refresh status (${err.message || 'network error'}). Showing last loaded details.`
            );
          }
        }
      } finally {
        inFlightRef.current = false;
        if (!silent) {
          setLoading(false);
        } else {
          setIsRefreshing(false);
        }
      }
    },
    []
  );

  const handleTrack = async () => {
    const idTrimmed = complaintId.trim();
    const mobileTrimmed = mobile.trim();

    if (!idTrimmed || !mobileTrimmed) {
      alert('Please enter both Complaint ID and Mobile Number');
      return;
    }

    await fetchTrackedComplaint({ idTrimmed, mobileTrimmed, silent: false });
  };

  useEffect(() => {
    if (!activeTarget || pollingPaused || typeof document === 'undefined') {
      return undefined;
    }

    let timerId = null;

    const startPolling = () => {
      if (timerId) clearInterval(timerId);
      if (document.visibilityState === 'hidden') return;
      timerId = setInterval(() => {
        if (document.visibilityState === 'visible') {
          fetchTrackedComplaint({
            idTrimmed: activeTarget.complaintId,
            mobileTrimmed: activeTarget.mobile,
            silent: true,
          });
        }
      }, AUTO_REFRESH_INTERVAL_MS);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        if (timerId) {
          clearInterval(timerId);
          timerId = null;
        }
      } else {
        const lastTime = lastUpdatedAtRef.current?.getTime() || 0;
        if (Date.now() - lastTime >= 10000) {
          fetchTrackedComplaint({
            idTrimmed: activeTarget.complaintId,
            mobileTrimmed: activeTarget.mobile,
            silent: true,
          });
        }
        startPolling();
      }
    };

    startPolling();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (timerId) clearInterval(timerId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      abortControllerRef.current?.abort();
    };
  }, [activeTarget, pollingPaused, fetchTrackedComplaint]);

  const handleClear = () => {
    abortControllerRef.current?.abort();
    setActiveTarget(null);
    setComplaintId('');
    setMobile('');
    setTracked(null);
    setNotFound(false);
    setTrackError('');
    setLastUpdatedAt(null);
    lastUpdatedAtRef.current = null;
    setRefreshError('');
    setPollingPaused(false);
    setVoteNotice({ type: '', text: '' });
  };

  const handleLookupByMobile = async () => {
    const trimmedMobile = searchMobile.trim();
    if (!/^[0-9]{10}$/.test(trimmedMobile)) {
      setLookupError('Please enter a valid 10-digit mobile number');
      setLookupResults(null);
      return;
    }

    setLookupError('');
    setLookupLoading(true);
    try {
      const data = await apiRequest('/api/complaints/lookup', {
        method: 'POST',
        body: { mobile: trimmedMobile },
      });
      setLookupResults(Array.isArray(data) ? data : []);
    } catch (err) {
      setLookupError(err.message || 'Unable to look up complaints.');
      setLookupResults(null);
    } finally {
      setLookupLoading(false);
    }
  };

  const handleFeedbackSubmit = async () => {
    if (!complaint?.complaint_id || !mobile.trim()) {
      setFeedbackNotice({
        type: 'error',
        text: 'Please track your complaint with your registered mobile number first.',
      });
      return;
    }

    setFeedbackSubmitting(true);
    setFeedbackNotice({ type: '', text: '' });
    try {
      const res = await apiRequest('/api/complaints/feedback', {
        method: 'POST',
        body: {
          complaint_id: complaint.complaint_id,
          mobile: mobile.trim(),
          rating,
          comment: feedbackText.trim(),
          resolution_confirmed: resolutionConfirmed,
        },
      });

      setTracked((prev) =>
        prev
          ? {
              ...prev,
              complaint: { ...prev.complaint, status: res.complaint_status },
              feedback: res.feedback,
              updates: res.updates || prev.updates,
            }
          : prev
      );
      setFeedbackEditing(false);
      setFeedbackNotice({
        type: 'success',
        text: res.message || 'Feedback saved successfully!',
      });
    } catch (err) {
      setFeedbackNotice({
        type: 'error',
        text: err.message || 'Unable to submit feedback right now.',
      });
    } finally {
      setFeedbackSubmitting(false);
    }
  };

  const handleVoteToggle = async () => {
    if (!complaint?.complaint_id || voteSubmitting) return;
    setVoteSubmitting(true);
    setVoteNotice({ type: '', text: '' });

    const currentlyVoted = Boolean(complaint.user_voted);
    try {
      const res = await apiRequest(
        `/api/complaints/${encodeURIComponent(complaint.complaint_id)}/votes`,
        {
          method: currentlyVoted ? 'DELETE' : 'POST',
        }
      );

      setTracked((prev) =>
        prev
          ? {
              ...prev,
              complaint: {
                ...prev.complaint,
                vote_count: res.vote_count,
                user_voted: res.user_voted,
              },
            }
          : prev
      );
      setVoteNotice({
        type: 'success',
        text: res.message || (res.user_voted ? 'Support recorded.' : 'Support withdrawn.'),
      });
    } catch (err) {
      setVoteNotice({
        type: 'error',
        text: err.message || 'Unable to update vote right now.',
      });
    } finally {
      setVoteSubmitting(false);
    }
  };

  const complaint = tracked?.complaint || null;
  const updates = tracked?.updates || [];
  const statusMeta = getStatusDisplayMeta(complaint?.status);
  const canVote = complaint ? isVoteEligibleStatus(complaint.status) : false;
  const evidenceImages = complaint?.images || [];
  const hasAudio =
    complaint?.audio_path && complaint.audio_path !== 'NULL' && complaint.audio_path !== '';

  return (
    <div className="page-track">
      <Navbar />

      <main className="app">
        {/* SPLIT-SCREEN TRACK & LOOKUP CONTAINER */}
        <section className="track-split-frame">
          <aside className="track-side-panel" aria-label="Complaint tracking guide">
            <div className="track-side-decor" aria-hidden="true" />
            <div className="track-side-inner">
              <div className="track-side-brand">
                <span className="track-side-mark">
                  <Landmark size={20} />
                </span>
                <span>GramSetu Citizen Portal</span>
              </div>

              <div className="track-side-pill">
                <ShieldCheck size={14} />
                <span>Live Citizen Status Lookup</span>
              </div>

              <h1 className="track-side-title">
                Track Your
                <br />
                Complaint
              </h1>
              <p className="track-side-desc">
                Check real-time Panchayat review stages, recover lost Complaint IDs using your
                mobile number, or share resolution feedback.
              </p>

              <div className="track-side-tiles">
                <div className="track-side-tile active">
                  <span className="track-tile-num">1</span>
                  <strong>Status &amp; Timeline</strong>
                </div>
                <div className="track-side-tile">
                  <span className="track-tile-num">2</span>
                  <strong>Find Lost ID</strong>
                </div>
                <div className="track-side-tile">
                  <span className="track-tile-num">3</span>
                  <strong>Votes &amp; Feedback</strong>
                </div>
              </div>
            </div>
          </aside>

          <div className="track-form-panel">
            <div className="track-panel-head">
              <h2>Search &amp; Track Progress</h2>
              <p>Use your Complaint ID to inspect progress, or retrieve IDs by mobile number.</p>
            </div>

            <div className="tracking-wrapper">
              <section className="track-subcard tracking-card">
                <div className="track-card-head">
                  <span className="track-card-icon">
                    <FileText size={18} />
                  </span>
                  <div>
                    <h3>Find Your Complaint</h3>
                    <p className="track-card-sub">View status timeline &amp; official remarks</p>
                  </div>
                </div>

                <div className="track-fields-grid">
                  <div className="form-group">
                    <label htmlFor="complaintId">
                      <Hash size={14} /> Complaint ID
                    </label>
                    <div className="input-icon">
                      <FileText size={16} />
                      <input
                        ref={complaintInputRef}
                        type="text"
                        id="complaintId"
                        placeholder="GS-2026-001245"
                        value={complaintId}
                        onChange={(e) => setComplaintId(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') mobileInputRef.current?.focus();
                        }}
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label htmlFor="mobile">
                      <Phone size={14} /> Mobile Number
                    </label>
                    <div className="input-icon">
                      <Phone size={16} />
                      <input
                        ref={mobileInputRef}
                        type="tel"
                        id="mobile"
                        placeholder="9876543210"
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleTrack();
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="btn-group">
                  <button type="button" className="btn btn-primary" id="trackBtn" onClick={handleTrack}>
                    <Search size={16} />
                    <span>Track Complaint</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    id="clearBtn"
                    onClick={handleClear}
                  >
                    <RotateCcw size={16} />
                    <span>Clear</span>
                  </button>
                </div>
              </section>

              <section className="track-subcard search-card">
                <div className="track-card-head">
                  <span className="track-card-icon">
                    <Search size={18} />
                  </span>
                  <div>
                    <h3>Find Your Complaint ID</h3>
                    <p className="track-card-sub">
                      Enter your registered mobile number to view all complaint IDs.
                    </p>
                  </div>
                </div>

                <div className="lookup-inline-row">
                  <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                    <label htmlFor="searchMobile">
                      <Phone size={14} /> Mobile Number
                    </label>
                    <div className="input-icon">
                      <Phone size={16} />
                      <input
                        type="text"
                        id="searchMobile"
                        placeholder="Enter 10-digit Mobile Number"
                        value={searchMobile}
                        onChange={(e) => setSearchMobile(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleLookupByMobile();
                        }}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary lookup-submit-btn"
                    id="searchComplaintBtn"
                    onClick={handleLookupByMobile}
                    disabled={lookupLoading}
                  >
                    {lookupLoading ? <Loader2 size={16} className="gs-spin" /> : <Search size={16} />}
                    <span>{lookupLoading ? 'Searching...' : 'Search IDs'}</span>
                  </button>
                </div>

                <div id="complaintList" className="mt-1">
                  {lookupError && <div className="feedback-notice error">{lookupError}</div>}
                  {!lookupError && lookupResults !== null && lookupResults.length === 0 && (
                    <div className="feedback-notice info">No complaints found for this number.</div>
                  )}
                  {lookupResults !== null &&
                    lookupResults.map((c) => (
                      <div
                        key={c.complaint_id}
                        className="complaint-card"
                        onClick={() => {
                          setComplaintId(c.complaint_id);
                          setMobile(searchMobile.trim());
                        }}
                      >
                        <div className="complaint-card-top">
                          <h4>{c.complaint_id}</h4>
                          <span className="complaint-card-status">{c.status}</span>
                        </div>
                        <p>{c.title}</p>
                      </div>
                    ))}
                </div>
              </section>
            </div>
          </div>
        </section>

        {/* LOADING STATE */}
        {loading && (
          <div id="loadingState" className="glass track-state-card">
            <div className="track-state-icon">
              <Loader2 size={24} className="gs-spin" />
            </div>
            <h3>Searching Complaint...</h3>
            <p className="text-muted" style={{ marginBottom: 0 }}>
              Please wait while we retrieve complaint details.
            </p>
          </div>
        )}

        {/* NON-404 ERROR STATE */}
        {trackError && !loading && (
          <section className="glass section-margin" id="trackErrorState">
            <div className="feedback-notice error" role="alert" style={{ marginTop: 0 }}>
              <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{trackError}</span>
            </div>
          </section>
        )}

        {/* TRACKING RESULTS */}
        {complaint && !loading && (
          <div id="trackingResults">
            <section className="glass section-margin">
              <div className="track-result-head">
                <div className="track-card-head" style={{ marginBottom: 0 }}>
                  <span className="track-card-icon">
                    <FileText size={18} />
                  </span>
                  <div>
                    <h2>Complaint Details</h2>
                    <p className="track-card-sub">{complaint.title || complaint.complaint_id}</p>
                  </div>
                </div>
                <span className={`status-badge ${statusMeta.barClass}`} id="statusBadge">
                  <span>{statusMeta.label}</span>
                </span>
              </div>

              <div className="refresh-meta-bar">
                <span className="refresh-meta-text">
                  <RefreshCw size={15} className={isRefreshing ? 'gs-spin' : ''} />
                  <span>
                    {lastUpdatedAt
                      ? `Last updated: ${lastUpdatedAt.toLocaleTimeString()} (auto-refreshes every 30s while open)`
                      : 'Auto-refresh active while tab is open'}
                  </span>
                </span>
                <button
                  type="button"
                  className="refresh-meta-btn"
                  disabled={isRefreshing || !activeTarget}
                  onClick={() =>
                    activeTarget &&
                    fetchTrackedComplaint({
                      idTrimmed: activeTarget.complaintId,
                      mobileTrimmed: activeTarget.mobile,
                      silent: true,
                    })
                  }
                >
                  <RefreshCw size={13} className={isRefreshing ? 'gs-spin' : ''} />
                  <span>{isRefreshing ? 'Refreshing...' : 'Refresh Now'}</span>
                </button>
              </div>
              {refreshError && <div className="feedback-notice error">{refreshError}</div>}

              <div className="desc-box">
                <h4>
                  <FileText size={16} />
                  <span>Complaint Description</span>
                </h4>
                <p id="complaintDescription">
                  {complaint.description || 'No description provided'}
                </p>
              </div>

              <div className="detail-grid" id="detailGrid">
                <div className="detail-item">
                  <div className="label">Complaint ID</div>
                  <div className="value">{complaint.complaint_id}</div>
                </div>
                <div className="detail-item">
                  <div className="label">Citizen</div>
                  <div className="value">
                    {complaint.is_anonymous ? 'Anonymous Citizen' : complaint.name || 'N/A'}
                  </div>
                </div>
                <div className="detail-item">
                  <div className="label">Category</div>
                  <div className="value">{complaint.category || 'N/A'}</div>
                </div>
                <div className="detail-item">
                  <div className="label">Mobile</div>
                  <div className="value">
                    {complaint.is_anonymous ? 'Hidden (Anonymous)' : complaint.mobile}
                  </div>
                </div>
                <div className="detail-item">
                  <div className="label">Village</div>
                  <div className="value">{complaint.village || 'N/A'}</div>
                </div>
                <div className="detail-item">
                  <div className="label">Submitted</div>
                  <div className="value">
                    {complaint.created_at
                      ? new Date(complaint.created_at).toLocaleString()
                      : 'N/A'}
                  </div>
                </div>
              </div>

              <div className="progress-panel">
                <div className="progress-track">
                  <div
                    className={`progress-fill ${statusMeta.barClass}`}
                    id="progressFill"
                    style={{ width: `${statusMeta.percentage}%` }}
                  />
                </div>
                <div className="progress-label">
                  <span>{statusMeta.leftLabel}</span>
                  <span id="progressPercentage">{statusMeta.stageLabel}</span>
                  <span>{statusMeta.rightLabel}</span>
                </div>
                {statusMeta.note && <p className="terminal-status-note">{statusMeta.note}</p>}
              </div>

              <div className="track-subsection">
                <h3 className="card-title-row">
                  <Clock size={18} />
                  <span>Status Timeline</span>
                </h3>
                <div className="timeline" id="timelineContainer">
                  {updates.length === 0 ? (
                    <p className="text-muted">No status updates available.</p>
                  ) : (
                    updates.map((item, idx) => {
                      const isLast = idx === updates.length - 1;
                      return (
                        <div key={idx} className="timeline-item">
                          <div className={`timeline-icon ${isLast ? 'current' : 'completed'}`}>
                            {isLast ? <Circle size={12} fill="currentColor" /> : <Check size={14} />}
                          </div>
                          <div className="timeline-content">
                            <div className="timeline-title">{item.status || 'Update'}</div>
                            <div className="timeline-sub">
                              {item.remarks || ''}
                              {item.updated_at && (
                                <span className="timeline-date">
                                  {new Date(item.updated_at).toLocaleString()}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="track-subsection" id="evidenceSection">
                <h3 className="card-title-row">
                  <Images size={18} />
                  <span>Uploaded Evidence</span>
                </h3>
                <div className="gallery" id="evidenceGallery">
                  {evidenceImages.length === 0 && !hasAudio && (
                    <p className="text-muted" style={{ marginBottom: 0 }}>
                      No evidence uploaded.
                    </p>
                  )}
                  {evidenceImages.map((imgPath, idx) => (
                    <div key={imgPath} className="gallery-item">
                      <Images size={15} />
                      <a href={resolveUploadUrl(imgPath)} target="_blank" rel="noreferrer">
                        View Image {evidenceImages.length > 1 ? idx + 1 : ''}
                      </a>
                    </div>
                  ))}
                  {hasAudio && (
                    <div className="gallery-item">
                      <Mic size={15} />
                      <audio controls style={{ height: '30px', maxWidth: '200px' }}>
                        <source src={resolveUploadUrl(complaint.audio_path)} type="audio/mpeg" />
                        Your browser does not support the audio element.
                      </audio>
                    </div>
                  )}
                </div>
              </div>

              <div className="community-vote-box">
                <div className="vote-meta-row">
                  <div>
                    <h3 className="card-title-row" style={{ marginBottom: '4px' }}>
                      <ThumbsUp size={17} />
                      <span>Community Support Votes</span>
                    </h3>
                    <small className="vote-helper-text">
                      {canVote
                        ? 'Citizens can support active complaints (one vote per browser, no account or login needed).'
                        : 'Voting is closed because this complaint is no longer in an active stage.'}
                    </small>
                  </div>
                  <div className="vote-count-pill">
                    <span>{Number(complaint.vote_count || 0)} Votes</span>
                    <button
                      type="button"
                      id="trackVoteBtn"
                      className="btn btn-secondary vote-action-btn"
                      disabled={!canVote || voteSubmitting}
                      onClick={handleVoteToggle}
                    >
                      {voteSubmitting
                        ? 'Saving...'
                        : complaint.user_voted
                          ? 'Withdraw Support'
                          : 'Support Complaint'}
                    </button>
                  </div>
                </div>
                {voteNotice.text && (
                  <div className={`feedback-notice ${voteNotice.type}`}>{voteNotice.text}</div>
                )}
              </div>

              <div className="track-subsection">
                <h3 className="card-title-row">
                  <Star size={18} />
                  <span>Citizen Feedback &amp; Reopening</span>
                </h3>

                {tracked?.feedback && !feedbackEditing ? (
                  <div className="feedback-summary-box">
                    <p className="feedback-summary-head">
                      <strong>Your Rating:</strong> {tracked.feedback.rating} / 5 Stars &middot;{' '}
                      <strong>Outcome:</strong>{' '}
                      {tracked.feedback.resolution_confirmed
                        ? 'Resolution Confirmed'
                        : 'Reopened (Issue Not Resolved)'}
                    </p>
                    {tracked.feedback.comment && (
                      <p className="feedback-summary-comment">
                        &ldquo;{tracked.feedback.comment}&rdquo;
                      </p>
                    )}
                    {complaint.status === 'Resolved' && (
                      <button
                        type="button"
                        className="btn btn-secondary feedback-edit-btn"
                        onClick={() => setFeedbackEditing(true)}
                      >
                        <Edit3 size={15} />
                        <span>Edit Feedback / Confirm Resolution</span>
                      </button>
                    )}
                  </div>
                ) : complaint.status === 'Resolved' ? (
                  <>
                    <div className="stars" id="starRating">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          className="star-btn"
                          data-star={star}
                          aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                          onClick={() => setRating(star)}
                        >
                          <Star
                            size={24}
                            fill={star <= rating ? '#E99A42' : 'none'}
                            color={star <= rating ? '#E99A42' : '#9AA59E'}
                          />
                        </button>
                      ))}
                    </div>

                    <div className="confirm-choice-group">
                      <button
                        type="button"
                        className={`confirm-choice-btn${resolutionConfirmed ? ' active-resolved' : ''}`}
                        onClick={() => setResolutionConfirmed(true)}
                      >
                        <CheckCircle2 size={16} />
                        <span>Yes, Issue Resolved</span>
                      </button>
                      <button
                        type="button"
                        className={`confirm-choice-btn${!resolutionConfirmed ? ' active-reopen' : ''}`}
                        onClick={() => setResolutionConfirmed(false)}
                      >
                        <RotateCcw size={16} />
                        <span>No, Reopen Complaint</span>
                      </button>
                    </div>

                    <div className="form-group" style={{ marginTop: '6px' }}>
                      <textarea
                        rows={2}
                        id="feedbackText"
                        className="feedback-textarea"
                        maxLength={1000}
                        placeholder="Optional comment about the resolution or why it needs reopening..."
                        value={feedbackText}
                        onChange={(e) => setFeedbackText(e.target.value)}
                      />
                    </div>
                    <div className="flex-center">
                      <button
                        type="button"
                        className="btn btn-primary"
                        id="submitFeedback"
                        disabled={feedbackSubmitting}
                        onClick={handleFeedbackSubmit}
                      >
                        {feedbackSubmitting ? (
                          <Loader2 size={16} className="gs-spin" />
                        ) : (
                          <Send size={16} />
                        )}
                        <span>
                          {feedbackSubmitting
                            ? 'Submitting...'
                            : resolutionConfirmed
                              ? 'Submit Feedback'
                              : 'Submit Feedback & Reopen Complaint'}
                        </span>
                      </button>
                      {tracked?.feedback && (
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => setFeedbackEditing(false)}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="feedback-notice info">
                    <span>
                      Feedback and complaint reopening become available once the Panchayat marks this
                      complaint as <strong>Resolved</strong>.
                    </span>
                  </div>
                )}

                {feedbackNotice.text && (
                  <div className={`feedback-notice ${feedbackNotice.type}`}>
                    {feedbackNotice.text}
                  </div>
                )}
              </div>
            </section>
          </div>
        )}

        {/* NOT FOUND STATE */}
        {notFound && !loading && (
          <section className="glass section-margin" id="notFoundState">
            <div className="not-found">
              <div className="not-found-icon" aria-hidden="true">
                <Search size={26} />
              </div>
              <h3>Complaint Not Found</h3>
              <p className="text-muted not-found-copy">
                Please check your Complaint ID and mobile number and try again.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                id="tryAgainBtn"
                onClick={() => {
                  setNotFound(false);
                  complaintInputRef.current?.focus();
                }}
              >
                <RotateCcw size={16} />
                <span>Try Again</span>
              </button>
            </div>
          </section>
        )}

        {/* FAQ SECTION */}
        <section className="glass section-margin">
          <div className="track-card-head">
            <span className="track-card-icon">
              <CircleHelp size={18} />
            </span>
            <div>
              <h2>Frequently Asked Questions</h2>
              <p className="track-card-sub">Quick answers for complaint tracking &amp; lookup</p>
            </div>
          </div>

          <div className="track-faq-grid">
            <div className="faq-item">
              <strong>How do I find my Complaint ID?</strong>
              <p>
                Your Complaint ID (starting with &apos;GS-&apos;) is shown on-screen immediately
                after submitting a complaint. You can also use &quot;Find Your Complaint ID&quot;
                above with your registered mobile number.
              </p>
            </div>
            <div className="faq-item">
              <strong>How are complaint statuses updated?</strong>
              <p>
                Panchayat officials update your complaint status as they review and act on it. While
                this tracking page stays open, it automatically checks for new updates.
              </p>
            </div>
            <div className="faq-item">
              <strong>Can I edit my complaint or submit feedback?</strong>
              <p>
                Submitted complaint details cannot be edited directly. Once a complaint is marked
                Resolved, you can rate the resolution, leave feedback, or reopen it here if the
                issue is not fixed.
              </p>
            </div>
            <div className="faq-item">
              <strong>Need help from your Panchayat?</strong>
              <p>
                Please check your status history above or contact your local Gram Panchayat office
                directly with your Complaint ID.
              </p>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
