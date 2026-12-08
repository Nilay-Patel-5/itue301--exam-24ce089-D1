import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function AgentPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [loadingHubs, setLoadingHubs] = useState(true);
  const [parcelId, setParcelId] = useState('');
  const [nextStatus, setNextStatus] = useState('in-transit');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadHubs() {
      setLoadingHubs(true);
      try {
        const data = await apiRequest('/hubs');
        if (!active) return;
        setHubs(data.hubs || []);
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Unable to load hubs.');
      } finally {
        if (active) setLoadingHubs(false);
      }
    }
    loadHubs();
    return () => {
      active = false;
    };
  }, []);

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
        `${data.hub.name} is now ${data.hub.isOperational ? 'Operational' : 'Not Operational'} (cache invalidated).`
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
      setMessage(
        `Parcel ${data.parcel.trackingId} updated to "${data.parcel.status}".`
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
          Status updates and hub operational controls for delivery agents.
          Manage parcel transitions (<code>booked → in-transit → out-for-delivery → delivered</code>)
          and toggle hub availability below.
        </p>

        {error && <div className="alert alert-error" style={{ marginTop: '12px' }}>{error}</div>}
        {message && <div className="alert alert-success" style={{ marginTop: '12px' }}>{message}</div>}

        <form className="form-stack" style={{ marginTop: '16px' }} onSubmit={handleAdvanceStatus}>
          <div className="form-group">
            <label htmlFor="parcelId">Parcel MongoDB ID (for status update)</label>
            <input
              id="parcelId"
              type="text"
              value={parcelId}
              onChange={(e) => setParcelId(e.target.value)}
              placeholder="Paste Parcel _id"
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
