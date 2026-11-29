import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Info, MapPin, ThumbsUp } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ComplaintClusterMap from '../components/ComplaintClusterMap';
import { apiRequest } from '../services/api';
import { isVoteEligibleStatus } from '../utils/statusProgress';
import '../styles/track.css';
import '../styles/features.css';

const CATEGORY_OPTIONS = [
  'Road Damage',
  'Street Light',
  'Drainage Issue',
  'Water Supply',
  'Garbage Collection',
  'Public Safety',
  'Other',
];

const STATUS_OPTIONS = ['Submitted', 'Verified', 'Assigned', 'In Progress', 'Resolved', 'Rejected'];

export default function PublicMapPage() {
  const [villages, setVillages] = useState([]);
  const [villageId, setVillageId] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');

  const [mapData, setMapData] = useState({
    complaints: [],
    markers: [],
    summary: { total: 0, mapped: 0, unmapped: 0 },
  });
  const [votingId, setVotingId] = useState('');
  const [voteFeedback, setVoteFeedback] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tileError, setTileError] = useState(false);

  useEffect(() => {
    document.title = 'GRAMSETU - Complaint Map';
    apiRequest('/api/villages')
      .then((res) => setVillages(Array.isArray(res.villages) ? res.villages : []))
      .catch(() => setVillages([]));
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const params = new URLSearchParams();
    if (villageId) params.set('village_id', villageId);
    if (category) params.set('category', category);
    if (status) params.set('status', status);
    const qs = params.toString();

    apiRequest(`/api/complaints/map${qs ? `?${qs}` : ''}`)
      .then((res) => {
        if (!active) return;
        setMapData({
          complaints: Array.isArray(res.complaints) ? res.complaints : [],
          markers: Array.isArray(res.markers) ? res.markers : [],
          summary: res.summary || { total: 0, mapped: 0, unmapped: 0 },
        });
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load complaint map right now.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [villageId, category, status]);

  return (
    <div className="page-track page-map">
      <Navbar />

      <main className="app">
        <section className="track-hero">
          <div className="badge">
            <MapPin size={14} />
            <span>Public Complaint Map</span>
          </div>
          <h1>Village Issues Map</h1>
          <p className="subhead">
            Explore reported issues across villages. Public markers show only privacy-safe
            approximate locations.
          </p>
        </section>

        <section className="glass">
          <div className="gs-map-filters">
            <select
              aria-label="Filter map by village"
              value={villageId}
              onChange={(e) => setVillageId(e.target.value)}
            >
              <option value="">All Villages</option>
              {villages.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.village_name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter map by category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">All Categories</option>
              {CATEGORY_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter map by status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">All Statuses</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="gs-map-summary">
            <span className="gs-summary-pill">
              Total Matching: <strong>{mapData.summary.total}</strong>
            </span>
            <span className="gs-summary-pill">
              Shown on Map: <strong>{mapData.summary.mapped}</strong>
            </span>
            <span className="gs-summary-pill">
              Without Location Pin: <strong>{mapData.summary.unmapped}</strong>
            </span>
          </div>

          {error && <div className="feedback-notice error">{error}</div>}
          {tileError && (
            <div className="feedback-notice info">
              <Info size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>Map tiles could not load right now. Matching complaints remain listed below.</span>
            </div>
          )}

          <ComplaintClusterMap
            markers={mapData.markers}
            isAdmin={false}
            onTileError={setTileError}
          />

          <div className="community-vote-box">
            <div className="vote-meta-row">
              <div>
                <h3 className="card-title-row" style={{ marginBottom: '4px' }}>
                  <ThumbsUp size={17} />
                  <span>Community Support Voting</span>
                </h3>
                <p style={{ color: 'var(--gs-text-secondary)', fontSize: '0.86rem' }}>
                  Citizens can support active public complaints below (one vote per complaint per
                  browser, no account or login required).
                </p>
              </div>
              <span className="vote-count-pill">
                <ThumbsUp size={14} />
                <span>Open Community Voting</span>
              </span>
            </div>
            {voteFeedback.text && (
              <div className={`feedback-notice ${voteFeedback.type}`}>
                {voteFeedback.text}
              </div>
            )}
          </div>

          <div style={{ marginTop: '24px' }}>
            <h2 className="card-title-row">
              <MapPin size={18} />
              <span>Public Complaints List ({mapData.complaints.length})</span>
            </h2>
            {loading ? (
              <p className="text-muted">Loading complaints...</p>
            ) : mapData.complaints.length === 0 ? (
              <p className="text-muted">No complaints match the selected filters.</p>
            ) : (
              <div className="gs-complaint-cards">
                {mapData.complaints.map((item) => {
                  const eligible = isVoteEligibleStatus(item.status);
                  const isBusy = votingId === item.complaint_id;
                  const statusClass = (item.status || '').toLowerCase().replace(/\s+/g, '-');
                  return (
                    <div key={item.complaint_id} className="gs-complaint-card">
                      <div className="gs-complaint-card-top">
                        <strong style={{ color: 'var(--gs-green-primary)' }}>
                          {item.complaint_id}
                        </strong>
                        <span className={`gs-status-pill ${statusClass}`}>{item.status}</span>
                      </div>
                      <h4>{item.title}</h4>
                      <p>
                        {item.village} &middot; {item.category}
                      </p>
                      <p>
                        {item.has_location ? 'Approx. map pin available' : 'Submitted without map pin'}{' '}
                        &middot; Votes: <strong>{item.vote_count}</strong>
                      </p>
                      <div className="vote-meta-row" style={{ marginTop: '6px' }}>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{
                            minHeight: '36px',
                            padding: '6px 12px',
                            fontSize: '0.82rem',
                            opacity: eligible ? 1 : 0.55,
                          }}
                          disabled={!eligible || isBusy}
                          title={
                            eligible
                              ? item.user_voted
                                ? 'Click to withdraw your support vote'
                                : 'Support this complaint'
                              : 'Voting is only open for active unresolved complaints'
                          }
                          onClick={async () => {
                            if (!eligible || votingId) return;
                            setVotingId(item.complaint_id);
                            setVoteFeedback({ type: '', text: '' });
                            try {
                              const res = await apiRequest(
                                `/api/complaints/${encodeURIComponent(item.complaint_id)}/votes`,
                                { method: item.user_voted ? 'DELETE' : 'POST' }
                              );
                              setMapData((prev) => ({
                                ...prev,
                                complaints: prev.complaints.map((c) =>
                                  c.complaint_id === item.complaint_id
                                    ? { ...c, vote_count: res.vote_count, user_voted: res.user_voted }
                                    : c
                                ),
                                markers: prev.markers.map((m) =>
                                  m.complaint_id === item.complaint_id
                                    ? { ...m, vote_count: res.vote_count, user_voted: res.user_voted }
                                    : m
                                ),
                              }));
                              setVoteFeedback({
                                type: 'success',
                                text: res.message || 'Support vote updated.',
                              });
                            } catch (err) {
                              setVoteFeedback({
                                type: 'error',
                                text: err.message || 'Unable to update vote.',
                              });
                            } finally {
                              setVotingId('');
                            }
                          }}
                        >
                          <ThumbsUp size={14} />
                          <span>
                            {isBusy
                              ? 'Saving...'
                              : item.user_voted
                                ? `Supported (${item.vote_count})`
                                : `Support (${item.vote_count})`}
                          </span>
                        </button>
                        <Link
                          to={`/track?id=${encodeURIComponent(item.complaint_id)}`}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            color: 'var(--gs-green-primary)',
                            fontSize: '0.85rem',
                            fontWeight: 600,
                            textDecoration: 'none',
                          }}
                        >
                          <span>Track Status</span>
                          <ArrowRight size={14} />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
