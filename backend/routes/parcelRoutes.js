const express = require('express');
const mongoose = require('mongoose');
const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');
const parcelEvents = require('../events/parcelEvents');

const router = express.Router();

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

function calculateCharge(weightKg, serviceType) {
  const base = 50 + 20 * weightKg;
  const multiplied = serviceType === 'express' ? base * 1.5 : base;
  return Math.round(multiplied);
}

async function generateTrackingId() {
  const existing = await Parcel.find({ trackingId: /^P\d+$/i })
    .select('trackingId')
    .lean();

  let maxNum = 0;
  for (const item of existing) {
    const num = parseInt(item.trackingId.slice(1), 10);
    if (!Number.isNaN(num) && num > maxNum) {
      maxNum = num;
    }
  }

  const nextNum = maxNum + 1;
  return `P${String(nextNum).padStart(3, '0')}`;
}

router.post(
  '/',
  authGuard,
  authorize('customer'),
  validateParcel,
  async (req, res, next) => {
    try {
      const {
        originHubId,
        destinationCity,
        weightKg,
        serviceType = 'standard',
      } = req.body;

      if (!mongoose.isValidObjectId(originHubId)) {
        return res.status(400).json({
          success: false,
          message: 'Origin hub does not exist or is not operational',
        });
      }

      const [hub, customer] = await Promise.all([
        Hub.findById(originHubId),
        Customer.findById(req.user.id).select('email'),
      ]);

      if (!hub || !hub.isOperational) {
        return res.status(400).json({
          success: false,
          message: 'Origin hub does not exist or is not operational',
        });
      }

      const charge = calculateCharge(weightKg, serviceType);
      const trackingId = await generateTrackingId();

      const parcel = await Parcel.create({
        trackingId,
        customerId: req.user.id,
        originHubId: hub._id,
        destinationCity: destinationCity.trim(),
        weightKg,
        serviceType,
        charge,
        status: 'booked',
      });

      res.status(201).json({
        success: true,
        parcel,
      });

      parcelEvents.emit('parcel-booked', {
        trackingId: parcel.trackingId,
        destinationCity: parcel.destinationCity,
        email: customer?.email || 'unknown@swiftparcel.com',
      });
      return undefined;
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/', authGuard, authorize('agent'), async (req, res, next) => {
  try {
    const parcels = await Parcel.find()
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      parcels,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/my', authGuard, authorize('customer'), async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      parcels,
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found',
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own parcel',
      });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: 'Only parcels with status "booked" can be cancelled',
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();

    return res.status(200).json({
      success: true,
      parcel,
    });
  } catch (err) {
    return next(err);
  }
});

router.patch(
  '/:id/status',
  authGuard,
  authorize('agent'),
  async (req, res, next) => {
    try {
      const idOrTracking = req.params.id;
      const parcel = /^(P\d+|SP\d+)$/i.test(idOrTracking)
        ? await Parcel.findOne({ trackingId: idOrTracking.toUpperCase() })
        : await Parcel.findById(idOrTracking);
      if (!parcel) {
        return res.status(404).json({
          success: false,
          message: 'Parcel not found',
        });
      }

      const currentIndex = FLOW.indexOf(parcel.status);
      if (currentIndex === -1 || currentIndex >= FLOW.length - 1) {
        return res.status(400).json({
          success: false,
          message: `Cannot advance parcel from status '${parcel.status}'`,
        });
      }

      const requestedStatus = req.body?.status;
      const newIndex =
        requestedStatus !== undefined
          ? FLOW.indexOf(requestedStatus)
          : currentIndex + 1;

      if (newIndex !== currentIndex + 1) {
        return res.status(400).json({
          success: false,
          message: `Invalid status transition from '${parcel.status}' to '${requestedStatus}'. Next allowed status is '${FLOW[currentIndex + 1]}'.`,
        });
      }

      parcel.status = FLOW[newIndex];
      await parcel.save();

      return res.status(200).json({
        success: true,
        parcel,
      });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
