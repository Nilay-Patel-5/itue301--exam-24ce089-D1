const ALLOWED_SERVICE_TYPES = ['standard', 'express'];

function validateParcel(req, res, next) {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body || {};

  if (!originHubId || typeof originHubId !== 'string' || !originHubId.trim()) {
    return res.status(400).json({
      success: false,
      message: 'originHubId is required',
    });
  }

  if (typeof destinationCity !== 'string' || destinationCity.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'destinationCity must be a non-empty string',
    });
  }

  if (typeof weightKg !== 'number' || Number.isNaN(weightKg) || !Number.isFinite(weightKg)) {
    return res.status(400).json({
      success: false,
      message: 'weightKg must be a valid number',
    });
  }

  if (weightKg < 0.1 || weightKg > 30) {
    return res.status(400).json({
      success: false,
      message: 'weightKg must be between 0.1 and 30 kg',
    });
  }

  const resolvedServiceType = serviceType === undefined ? 'standard' : serviceType;
  if (!ALLOWED_SERVICE_TYPES.includes(resolvedServiceType)) {
    return res.status(400).json({
      success: false,
      message: 'serviceType must be either standard or express',
    });
  }

  return next();
}

module.exports = validateParcel;
