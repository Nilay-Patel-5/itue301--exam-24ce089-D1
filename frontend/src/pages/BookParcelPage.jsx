import { useState } from 'react';

const SAMPLE_HUBS = [
  { _id: 'hub-1', name: 'Anand Central Hub', city: 'Anand', isOperational: true },
  { _id: 'hub-2', name: 'Ahmedabad West Hub', city: 'Ahmedabad', isOperational: true },
];

export default function BookParcelPage() {
  const [originHubId, setOriginHubId] = useState(SAMPLE_HUBS[0]._id);
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [serviceType, setServiceType] = useState('standard');
  const [bookedTrackingId, setBookedTrackingId] = useState('');

  // Derived during render from state values (not stored in separate state)
  const numericWeight = Number(weightKg);
  const hasValidWeight = weightKg !== '' && !Number.isNaN(numericWeight) && numericWeight > 0;
  const estimate = hasValidWeight
    ? Math.round((50 + 20 * numericWeight) * (serviceType === 'express' ? 1.5 : 1))
    : 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    setBookedTrackingId(`SP${Date.now()}`);
  };

  return (
    <section className="card" style={{ maxWidth: '560px', margin: '0 auto' }}>
      <div className="page-header">
        <h1>Book a Parcel</h1>
      </div>

      {bookedTrackingId && (
        <div className="alert alert-success">
          Parcel booked! Tracking ID: <strong>{bookedTrackingId}</strong>
        </div>
      )}

      <form className="form-stack" onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="originHubId">Origin Hub</label>
          <select
            id="originHubId"
            value={originHubId}
            onChange={(e) => setOriginHubId(e.target.value)}
            required
          >
            {SAMPLE_HUBS.map((hub) => (
              <option key={hub._id} value={hub._id}>
                {hub.name} ({hub.city})
              </option>
            ))}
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

        <div className="estimate-box">
          Estimated charge: ₹{estimate}
        </div>

        <button type="submit" className="btn btn-primary">
          Confirm Booking
        </button>
      </form>
    </section>
  );
}
