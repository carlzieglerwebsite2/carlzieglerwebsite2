/* Small astronomy toolkit: sidereal time, horizon coordinates, the Sun, places. */
(function () {
  'use strict';
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;
  const norm360 = a => ((a % 360) + 360) % 360;

  function jd(date) { return date.getTime() / 86400000 + 2440587.5; }
  // Greenwich mean sidereal time in degrees (IAU 1982)
  function gmst(date) {
    const d = jd(date) - 2451545.0, T = d / 36525;
    return norm360(280.46061837 + 360.98564736629 * d + 0.000387933 * T * T - T * T * T / 38710000);
  }
  function lst(date, lon) { return norm360(gmst(date) + lon); }
  function vec(ra, dec) {
    const a = ra * D2R, d = dec * D2R, c = Math.cos(d);
    return [c * Math.cos(a), c * Math.sin(a), Math.sin(d)];
  }
  function radec(v) {
    return [norm360(Math.atan2(v[1], v[0]) * R2D), Math.asin(Math.max(-1, Math.min(1, v[2]))) * R2D];
  }
  // Local frame (east, north, up) as equatorial unit vectors
  function localFrame(date, lat, lon) {
    const L = lst(date, lon) * D2R, p = lat * D2R;
    const up = [Math.cos(p) * Math.cos(L), Math.cos(p) * Math.sin(L), Math.sin(p)];
    const east = [-Math.sin(L), Math.cos(L), 0];
    const north = cross(up, east);
    return { east, north, up, lst: L * R2D };
  }
  function altaz(ra, dec, frame) {
    const v = vec(ra, dec);
    const u = dot(v, frame.up), e = dot(v, frame.east), n = dot(v, frame.north);
    return { alt: Math.asin(Math.max(-1, Math.min(1, u))) * R2D, az: norm360(Math.atan2(e, n) * R2D) };
  }
  function dirFromAltAz(az, alt, frame) {
    const a = az * D2R, h = alt * D2R, ch = Math.cos(h);
    const out = [0, 0, 0];
    for (let i = 0; i < 3; i++) out[i] = ch * (Math.sin(a) * frame.east[i] + Math.cos(a) * frame.north[i]) + Math.sin(h) * frame.up[i];
    return out;
  }
  // Low-precision solar position (Astronomical Almanac), good to ~0.01 deg
  function sun(date) {
    const n = jd(date) - 2451545.0;
    const L = norm360(280.460 + 0.9856474 * n), g = norm360(357.528 + 0.9856003 * n) * D2R;
    const lam = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * D2R, eps = (23.439 - 0.0000004 * n) * D2R;
    const ra = norm360(Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)) * R2D);
    const dec = Math.asin(Math.sin(eps) * Math.sin(lam)) * R2D;
    return { ra, dec };
  }
  function sunAlt(date, lat, lon) { const s = sun(date); return altaz(s.ra, s.dec, localFrame(date, lat, lon)).alt; }
  // Low-order lunar arguments relative to J2000. Keep the signed elongation
  // for waxing/waning and estimate the phase angle for the illuminated area.
  // The footer only displays whole percentages, not an observing ephemeris.
  function moonPhase(date) {
    const t = (jd(date) - 2451545) / 36525;
    const angle = deg => norm360(deg) * D2R;
    const D = angle(297.85019 + 445267.1114*t - 0.001882*t*t);
    const M = angle(357.52911 + 35999.05029*t - 0.000154*t*t);
    const m = angle(134.9634 + 477198.86751*t + 0.008741*t*t);
    const F = angle(93.2721 + 483202.01752*t - 0.003654*t*t);
    const sin = Math.sin;
    const lon = D + D2R * (
      6.289*sin(m) + 1.274*sin(2*D-m) + 0.658*sin(2*D) + 0.214*sin(2*m)
      - 2.101*sin(M) - 0.114*sin(2*F) - 0.059*sin(2*D-2*m)
      - 0.057*sin(2*D-M-m) + 0.053*sin(2*D+m) + 0.046*sin(2*D-M)
      + 0.041*sin(M-m) - 0.035*sin(D) - 0.031*sin(M+m) - 0.020*sin(2*M)
    );
    const lat = D2R * (5.128*sin(F) + 0.281*sin(m+F) + 0.278*sin(m-F) + 0.173*sin(2*D-F));
    const separation = Math.acos(Math.cos(lon)*Math.cos(lat));
    // Include the finite distance to the Sun, using the mean distance ratio.
    const phase = Math.atan2(sin(separation), 0.00257 - Math.cos(separation));
    const fraction = (1 + Math.cos(phase))/2;
    const elongation = norm360(lon*R2D);
    const waxing = elongation < 180;
    const near = Math.round(elongation/90);
    const primary = ['New Moon','First quarter','Full Moon','Last quarter'];
    const name = Math.abs(elongation-near*90) <= 6 ? primary[near%4] :
      (waxing ? 'Waxing ' : 'Waning ') + (fraction<.5 ? 'crescent' : 'gibbous');
    return { name, fraction, waxing };
  }

  // Standard sunrise/sunset and astronomical twilight limits. This describes
  // sunlight at the site, independent of clouds, moonlight or public hours.
  function skyStatus(date, site) {
    const alt = sunAlt(date, site.lat, site.lon);
    return alt >= -50/60 ? 'Daytime' : alt > -18 ? 'Twilight' : 'Astronomical night';
  }

  // Kasten & Young (1989) airmass
  function airmass(alt) { return alt <= 0 ? Infinity : 1 / (Math.sin(alt * D2R) + 0.50572 * Math.pow(alt + 6.07995, -1.6364)); }
  function transitAirmass(dec, lat) { return airmass(90 - Math.abs(lat - dec)); }
  function compass(az) {
    return ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'][Math.round(norm360(az) / 45) % 8];
  }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function normalize(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

  // Where is the visitor? Time zone -> principal city, no permission needed.
  function visitor() {
    let tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    const table = window.TZ_COORDS || {};
    if (table[tz]) {
      const city = tz.split('/').pop().replace(/_/g, ' ');
      return { lat: table[tz][0], lon: table[tz][1], place: city, tz, approximate: true };
    }
    const off = -new Date().getTimezoneOffset() / 60;
    return { lat: 35, lon: off * 15, place: '', tz, approximate: true };
  }

  // Observatories
  const SITES = {
    soar: { name: 'SOAR', place: 'Cerro Pachón, Chile', lat: -30.2378, lon: -70.7337, tz: 'America/Santiago', D: 4.1 },
    palomar: { name: 'Palomar 1.5 m', place: 'Palomar Observatory, California', lat: 33.3563, lon: -116.8650, tz: 'America/Los_Angeles', D: 1.5 },
    sfa: { name: 'SFA Observatory', place: 'Nacogdoches, Texas', lat: 31.7598, lon: -94.6613, tz: 'America/Chicago' }
  };
  function localTime(date, tz) {
    try { return new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz }).format(date); }
    catch (e) { return ''; }
  }

  window.Astro = { D2R, R2D, jd, gmst, lst, vec, radec, localFrame, altaz, dirFromAltAz, sun, sunAlt, moonPhase, skyStatus, airmass, transitAirmass, compass, dot, cross, normalize, visitor, SITES, localTime, norm360 };
})();
