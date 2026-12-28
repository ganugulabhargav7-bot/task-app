const express = require('express');

const router = express.Router();

// Third-party API: Open-Meteo (free, no API key).
async function getJson(url, params) {
  const response = await fetch(`${url}?${new URLSearchParams(params)}`, {
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Open-Meteo returned ${response.status}`);
  return response.json();
}

router.get('/', async (req, res) => {
  const { city } = req.query;
  if (typeof city !== 'string' || !city.trim()) {
    return res.status(400).json({ error: 'City is required' });
  }
  try {
    const { results } = await getJson('https://geocoding-api.open-meteo.com/v1/search', {
      name: city.trim(), count: 1,
    });
    if (!results?.length) return res.status(404).json({ error: 'City not found' });

    const { name, country, latitude, longitude } = results[0];
    const { current } = await getJson('https://api.open-meteo.com/v1/forecast', {
      latitude, longitude, current: 'temperature_2m,wind_speed_10m',
    });
    res.json({ city: name, country, temperatureC: current.temperature_2m, windKmh: current.wind_speed_10m });
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: 'Weather service is unavailable' });
  }
});

module.exports = router;
