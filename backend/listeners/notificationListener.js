const parcelEvents = require('../events/parcelEvents');

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, email }) => {
  try {
    console.log(
      `[NOTIFY] start ${new Date().toISOString()} | Parcel ${trackingId} -> ${destinationCity} (customer: ${email})`
    );
    await delay(2000);
    console.log(
      `[NOTIFY] done  ${new Date().toISOString()} | SMS notification sent for ${trackingId}`
    );
  } catch (err) {
    console.error(
      `[NOTIFY] error ${new Date().toISOString()} | Failed notification for ${trackingId}:`,
      err.message
    );
  }
});

parcelEvents.on('error', (err) => {
  console.error(`[NOTIFY] emitter error ${new Date().toISOString()} |`, err.message);
});

module.exports = parcelEvents;
