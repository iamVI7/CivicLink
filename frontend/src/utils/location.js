// ─── Prayagraj boundary box ────────────────────────────────────────────────────
// Approximate bounding box covering Prayagraj city limits
export const PRAYAGRAJ_BOUNDS = {
  minLat: 25.3000,
  maxLat: 25.6500,
  minLng: 81.6800,
  maxLng: 82.0500,
};

export const PRAYAGRAJ_CENTER = { lat: 25.4358, lng: 81.8463 };

/**
 * Returns true if the given coordinates fall within Prayagraj bounds
 */
export const isWithinPrayagraj = (lat, lng) => {
  return (
    lat >= PRAYAGRAJ_BOUNDS.minLat &&
    lat <= PRAYAGRAJ_BOUNDS.maxLat &&
    lng >= PRAYAGRAJ_BOUNDS.minLng &&
    lng <= PRAYAGRAJ_BOUNDS.maxLng
  );
};

export const getUserLocation = () => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by your browser'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        // ── Prayagraj restriction ──────────────────────────────────────────
        if (!isWithinPrayagraj(lat, lng)) {
          reject(new Error('This platform currently supports Prayagraj only.'));
          return;
        }

        resolve({
          lat,
          lng,
          accuracy: position.coords.accuracy
        });
      },
      (error) => {
        let message;
        switch (error.code) {
          case error.PERMISSION_DENIED:
            message = 'Please enable location access to report issues';
            break;
          case error.POSITION_UNAVAILABLE:
            message = 'Location information is unavailable';
            break;
          case error.TIMEOUT:
            message = 'Location request timed out';
            break;
          default:
            message = 'An unknown error occurred';
        }
        reject(new Error(message));
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  });
};

export const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const toRad = (value) => value * Math.PI / 180;