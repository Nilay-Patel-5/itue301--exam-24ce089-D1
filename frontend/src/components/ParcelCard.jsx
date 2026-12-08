const STATUS_COLORS = {
  booked: '#2563eb',            // blue
  'in-transit': '#ea580c',      // orange
  'out-for-delivery': '#7c3aed',// purple
  delivered: '#16a34a',         // green
  cancelled: '#6b7280',         // grey
};

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  const badgeColor = STATUS_COLORS[status] || '#6b7280';

  return (
    <article className="parcel-card">
      <div className="parcel-card-header">
        <span className="tracking-id">{trackingId}</span>
        <div className="parcel-badges">
          {serviceType === 'express' && (
            <span className="express-tag">EXPRESS</span>
          )}
          <span
            className="status-pill"
            style={{ backgroundColor: badgeColor }}
          >
            {status}
          </span>
        </div>
      </div>

      <div className="parcel-details">
        <div>
          <span className="parcel-detail-label">Destination</span>
          <span className="parcel-detail-value">{destinationCity}</span>
        </div>
        <div>
          <span className="parcel-detail-label">Weight</span>
          <span className="parcel-detail-value">{weightKg} kg</span>
        </div>
        <div>
          <span className="parcel-detail-label">Service</span>
          <span className="parcel-detail-value" style={{ textTransform: 'capitalize' }}>
            {serviceType}
          </span>
        </div>
        <div>
          <span className="parcel-detail-label">Charge</span>
          <span className="parcel-detail-value">₹{charge}</span>
        </div>
      </div>

      {status === 'booked' && (
        <div className="parcel-card-actions">
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => onCancel(trackingId)}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}
