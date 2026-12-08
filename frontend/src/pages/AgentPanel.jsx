import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

const STATUS_COLORS = {
  booked: '#2563eb',
  'in-transit': '#ea580c',
  'out-for-delivery': '#7c3aed',
  delivered: '#16a34a',
  cancelled: '#6b7280',
};

export default function AgentPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [loadingHubs, setLoadingHubs] = useState(true);
  const [parcels, setParcels] = useState([]);
  const [loadingParcels, setLoadingParcels] = useState(true);

  const [parcelId, setParcelId] = useState('');
  const [nextStatus, setNextStatus] = useState('in-transit');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadAgentData() {
      setLoadingHubs(true);
      setLoadingParcels(true);
      try {
        const [hubData, parcelData] = await Promise.all([
          apiRequest('/hubs'),
          apiRequest('/parcels', { token }),
        ]);
        if (!active) return;
        setHubs(hubData.hubs || []);
        setParcels(parcelData.parcels || []);
      } catch (err) {
        if (!active) return;
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError(err.message || 'Unable to load agent workspace data.');
      } finally {
        if (active) {
          setLoadingHubs(false);
          setLoadingParcels(false);
        }
      }
    }
    loadAgentData();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const handleToggleHub = async (hubId) => {
    setError('');
    setMessage('');
    try {
      const data = await apiRequest(`/hubs/${hubId}`, {
        method: 'PATCH',
        token,
      });
      setHubs((prev) =>
        prev.map((h) => (h._id === data.hub._id ? data.hub : h))
      );
      setMessage(
        `${data.hub.name} is now ${data.hub.isOperational ? 'Operational' : 'Inactive'}.`
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Failed to update hub.');
    }
  };

  const handleSelectParcel = (parcel) => {
    setParcelId(parcel.trackingId);
    const idx = FLOW.indexOf(parcel.status);
    if (idx !== -1 && idx < FLOW.length - 1) {
      setNextStatus(FLOW[idx + 1]);
    }
    setError('');
    setMessage('');
  };

  const handleAdvanceStatus = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const data = await apiRequest(`/parcels/${parcelId.trim()}/status`, {
        method: 'PATCH',
        token,
        body: { status: nextStatus },
      });
      const updated = data.parcel;
      setParcels((prev) =>
        prev.map((p) => (p._id === updated._id ? { ...p, status: updated.status } : p))
      );
      setMessage(
        `Parcel ${updated.trackingId} updated to "${updated.status}".`
      );
      setParcelId('');
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Failed to update parcel status.');
    }
  };

  return (
    <section className="form-stack" style={{ gap: '20px' }}>
      <div className="card">
        <div className="page-header">
          <h1>Delivery Agent Panel</h1>
        </div>
        <p>
          Manage parcel delivery transitions (Booked → In Transit → Out for Delivery → Delivered)
          and update hub operational availability below.
        </p>

        {error && <div className="alert alert-error" style={{ marginTop: '12px' }}>{error}</div>}
        {message && <div className="alert alert-success" style={{ marginTop: '12px' }}>{message}</div>}

        <form className="form-stack" style={{ marginTop: '16px' }} onSubmit={handleAdvanceStatus}>
          <div className="form-group">
            <label htmlFor="parcelId">Tracking ID</label>
            <input
              id="parcelId"
              type="text"
              value={parcelId}
              onChange={(e) => setParcelId(e.target.value)}
              placeholder="e.g. SP948412"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="nextStatus">Next Status</label>
            <select
              id="nextStatus"
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value)}
            >
              <option value="in-transit">in-transit</option>
              <option value="out-for-delivery">out-for-delivery</option>
              <option value="delivered">delivered</option>
            </select>
          </div>
          <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
            Update Parcel Status
          </button>
        </form>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Active Parcels</h2>
        {loadingParcels ? (
          <div className="loading-box">Loading parcels...</div>
        ) : parcels.length === 0 ? (
          <p>No parcels booked yet.</p>
        ) : (
          <div className="form-stack">
            {parcels.map((parcel) => {
              const idx = FLOW.indexOf(parcel.status);
              const canAdvance = idx !== -1 && idx < FLOW.length - 1;
              return (
                <div
                  key={parcel._id || parcel.trackingId}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    padding: '10px 12px',
                    border: '1px solid var(--border)',
                    borderRadius: '8px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <strong className="tracking-id">{parcel.trackingId}</strong>{' '}
                    → {parcel.destinationCity} ({parcel.weightKg} kg){' '}
                    <span
                      className="status-pill"
                      style={{
                        backgroundColor: STATUS_COLORS[parcel.status] || '#6b7280',
                        marginLeft: '8px',
                      }}
                    >
                      {parcel.status}
                    </span>
                  </div>
                  {canAdvance && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleSelectParcel(parcel)}
                    >
                      Select
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Hub Operational Status</h2>
        {loadingHubs ? (
          <div className="loading-box">Loading hubs...</div>
        ) : (
          <div className="form-stack">
            {hubs.map((hub) => (
              <div
                key={hub._id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  padding: '10px 12px',
                  border: '1px solid var(--border)',
                  borderRadius: '8px',
                }}
              >
                <div>
                  <strong>{hub.name}</strong> ({hub.city} - {hub.pincode}){' '}
                  <span
                    className="status-pill"
                    style={{
                      backgroundColor: hub.isOperational ? '#16a34a' : '#6b7280',
                      marginLeft: '8px',
                    }}
                  >
                    {hub.isOperational ? 'Operational' : 'Inactive'}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleToggleHub(hub._id)}
                >
                  Toggle
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
