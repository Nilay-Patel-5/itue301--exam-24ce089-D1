import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedParcel, setBookedParcel] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadHubs() {
      setHubsLoading(true);
      try {
        const data = await apiRequest('/hubs');
        if (!active) return;
        const list = data.hubs || [];
        setHubs(list);
        const firstOperational = list.find((h) => h.isOperational) || list[0];
        if (firstOperational) {
          setOriginHubId(firstOperational._id);
        }
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Unable to load origin hubs.');
      } finally {
        if (active) setHubsLoading(false);
      }
    }
    loadHubs();
    return () => {
      active = false;
    };
  }, []);

  // Derived during render from state values (not stored in separate state)
  const numericWeight = Number(weightKg);
  const hasValidWeight =
    weightKg !== '' && !Number.isNaN(numericWeight) && numericWeight > 0;
  const estimate = hasValidWeight
    ? Math.round((50 + 20 * numericWeight) * (serviceType === 'express' ? 1.5 : 1))
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedParcel(null);
    setSubmitting(true);

    try {
      const data = await apiRequest('/parcels', {
        method: 'POST',
        token,
        body: {
          originHubId,
          destinationCity: destinationCity.trim(),
          weightKg: Number(weightKg),
          serviceType,
        },
      });
      setBookedParcel(data.parcel);
      setDestinationCity('');
      setWeightKg('');
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Failed to book parcel.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="card" style={{ maxWidth: '560px', margin: '0 auto' }}>
      <div className="page-header">
        <h1>Book a Parcel</h1>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {bookedParcel && (
        <div className="alert alert-success">
          Parcel booked successfully! Tracking ID:{' '}
          <strong>{bookedParcel.trackingId}</strong> (Charge: ₹{bookedParcel.charge})
        </div>
      )}

      <form className="form-stack" onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="originHubId">Origin Hub</label>
          <select
            id="originHubId"
            value={originHubId}
            onChange={(e) => setOriginHubId(e.target.value)}
            disabled={hubsLoading || hubs.length === 0}
            required
          >
            {hubsLoading ? (
              <option value="">Loading hubs...</option>
            ) : hubs.length === 0 ? (
              <option value="">No hubs available</option>
            ) : (
              hubs.map((hub) => (
                <option key={hub._id} value={hub._id}>
                  {hub.name} ({hub.city})
                  {!hub.isOperational ? ' [Not Operational]' : ''}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="destinationCity">Destination City</label>
          <input
            id="destinationCity"
            type="text"
            value={destinationCity}
            onChange={(e) => setDestinationCity(e.target.value)}
            placeholder="e.g. Surat"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="weightKg">Weight (kg)</label>
          <input
            id="weightKg"
            type="number"
            step="0.1"
            min="0.1"
            max="30"
            value={weightKg}
            onChange={(e) => setWeightKg(e.target.value)}
            placeholder="e.g. 2"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="serviceType">Service Type</label>
          <select
            id="serviceType"
            value={serviceType}
            onChange={(e) => setServiceType(e.target.value)}
          >
            <option value="standard">Standard</option>
            <option value="express">Express (1.5x)</option>
          </select>
        </div>

        <div className="estimate-box">Estimated charge: ₹{estimate}</div>

        <button
          type="submit"
          className="btn btn-primary"
          disabled={submitting || hubsLoading}
        >
          {submitting ? 'Booking Parcel...' : 'Confirm Booking'}
        </button>
      </form>
    </section>
  );
}
