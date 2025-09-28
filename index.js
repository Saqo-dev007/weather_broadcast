navigator.geolocation.getCurrentPosition(
    (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        console.log("My position:", lat, lng);

        getCityFromCoords(lat, lng);
    },
    (err) => {
        console.error("Error getting location:", err);
    },
    { enableHighAccuracy: true }
);

function getCityFromCoords(lat, lng) {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`;

    fetch(url)
        .then(res => res.json())
        .then(data => {
            const city = data.address.city || data.address.town || data.address.village;
            console.log("City:", city);
        })
        .catch(err => console.error(err));
}

// --- Configuration ---
// Use the URL the user provided by default. You can swap appid here if you want.
const BASE_URL = 'https://api.openweathermap.org/data/2.5/weather';
const DEFAULT_APPID = '23f31bc49f04fc27f0b66b2100386458'; // your provided key

// DOM
const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const unitsSelect = document.getElementById('unitsSelect');
const langSelect = document.getElementById('langSelect');
const jsonEl = document.getElementById('json');
const statusEl = document.getElementById('status');
const lastUpdateEl = document.getElementById('lastUpdate');

// display fields
const cityNameEl = document.getElementById('cityName');
const countryEl = document.getElementById('country');
const localTimeEl = document.getElementById('localTime');
const headlineEl = document.getElementById('headline');
const descEl = document.getElementById('desc');
const tempEl = document.getElementById('temp');
const feelsEl = document.getElementById('feels');
const humidityEl = document.getElementById('humidity');
const windEl = document.getElementById('wind');
const pressureEl = document.getElementById('pressure');
const coordEl = document.getElementById('coord');
const visibilityEl = document.getElementById('visibility');
const sunriseEl = document.getElementById('sunrise');
const sunsetEl = document.getElementById('sunset');
const tzEl = document.getElementById('tz');
const cloudsEl = document.getElementById('clouds');
const weatherIconEl = document.getElementById('weatherIcon');

const copyBtn = document.getElementById('copyJson');
const downloadBtn = document.getElementById('downloadJson');
const clearBtn = document.getElementById('clearBtn');

// utilities
function setStatus(s) { statusEl.textContent = s }
function formatTimeFromEpoch(epochSec, tzOffsetSec) {
    const d = new Date((epochSec + tzOffsetSec) * 1000);
    return d.toUTCString().replace('GMT', '');
}
function toLocalTimeString(epochSec, tzOffsetSec) {
    const d = new Date((epochSec + tzOffsetSec) * 1000);
    // human-friendly
    return d.toISOString().replace('T', ' ').replace('.000Z', '');
}

// fetch and render
async function fetchWeather(city) {
    const units = unitsSelect.value;
    const lang = langSelect.value;
    const url = `${BASE_URL}?q=${encodeURIComponent(city)}&appid=${DEFAULT_APPID}&units=${units}&lang=${lang}`;
    setStatus('fetching...');
    try {
        const resp = await fetch(url);
        const data = await resp.json();
        if (!resp.ok) {
            setStatus('error');
            showError(data);
            return;
        }
        setStatus('ok');
        lastUpdateEl.textContent = new Date().toLocaleString();
        renderData(data);
    } catch (err) {
        console.error(err);
        setStatus('network error');
    }
}

function showError(data) {
    jsonEl.textContent = JSON.stringify(data, null, 2);
    headlineEl.textContent = 'Error';
    descEl.textContent = data.message || 'Unable to fetch';
}

function renderData(d) {
    // populate headline
    const weather = (d.weather && d.weather[0]) || {};
    headlineEl.textContent = `${d.name || ''} ${d.sys && d.sys.country ? ',' + d.sys.country : ''}`;
    descEl.textContent = weather.description ? weather.description.charAt(0).toUpperCase() + weather.description.slice(1) : '';

    // temp and units
    const units = unitsSelect.value;
    const tempUnit = units === 'metric' ? '°C' : units === 'imperial' ? '°F' : 'K';
    tempEl.textContent = d.main && typeof d.main.temp !== 'undefined' ? Math.round(d.main.temp) + tempUnit : '--';
    feelsEl.textContent = d.main && typeof d.main.feels_like !== 'undefined' ? `feels like ${Math.round(d.main.feels_like)}${tempUnit}` : '';

    humidityEl.textContent = d.main && d.main.humidity ? d.main.humidity + ' %' : '--';
    pressureEl.textContent = d.main && d.main.pressure ? d.main.pressure + ' hPa' : '--';
    windEl.textContent = d.wind ? (d.wind.speed + (units === 'metric' ? ' m/s' : ' mph')) + (d.wind.deg ? ` • ${d.wind.deg}°` : '') : '--';

    coordEl.textContent = d.coord ? `${d.coord.lat.toFixed(4)}, ${d.coord.lon.toFixed(4)}` : '--';
    visibilityEl.textContent = typeof d.visibility !== 'undefined' ? (d.visibility / 1000) + ' km' : '--';
    cloudsEl.textContent = d.clouds && typeof d.clouds.all !== 'undefined' ? d.clouds.all + ' %' : '--';

    tzEl.textContent = typeof d.timezone !== 'undefined' ? `UTC ${d.timezone / 3600 >= 0 ? '+' : ''}${d.timezone / 3600} (${d.timezone} sec)` : '--';
    sunriseEl.textContent = d.sys && d.sys.sunrise ? toLocalTimeString(d.sys.sunrise, d.timezone) : '--';
    sunsetEl.textContent = d.sys && d.sys.sunset ? toLocalTimeString(d.sys.sunset, d.timezone) : '--';

    cityNameEl.textContent = d.name || '--';
    countryEl.textContent = d.sys && d.sys.country ? d.sys.country : '--';
    localTimeEl.textContent = new Date((Date.now() / 1000 + (d.timezone || 0)) * 1000).toISOString().replace('T', ' ').replace('.000Z', '');

    // icon
    if (weather.icon) {
        const iconUrl = `https://openweathermap.org/img/wn/${weather.icon}@4x.png`;
        weatherIconEl.innerHTML = `<img src="${iconUrl}" alt="${weather.description || ''}" style="width:100%;height:100%;object-fit:contain">`;
    } else {
        weatherIconEl.innerHTML = `<svg width="56" height="56" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6 14a4 4 0 0 1 0-8 4 4 0 0 1 0 8z" stroke="#cfe9ff" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    }

    // raw JSON
    jsonEl.innerHTML = syntaxHighlight(JSON.stringify(d, null, 2));
}

// JSON pretty syntax highlight
function syntaxHighlight(json) {
    json = json.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return json.replace(/(\"(.*?)\"\:)|(\b-?\d+(?:\.\d+)?(?:e[+\-]?\d+)?\b)|(\btrue\b|\bfalse\b)|(null)/g, function (match) {
        if (/\":$/.test(match)) return '<span style="color:#93c5fd">' + match + '</span>'; // keys
        if (/^\"/.test(match)) return '<span style="color:#fde68a">' + match + '</span>'; // strings
        if (/true|false/.test(match)) return '<span style="color:#fca5a5">' + match + '</span>'; // bool
        if (/null/.test(match)) return '<span style="color:#9ca3af">' + match + '</span>';
        return '<span style="color:#a7f3d0">' + match + '</span>'; // numbers
    });
}

// copy, download, clear
copyBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(jsonEl.textContent).then(() => { alert('JSON copied to clipboard') }).catch(() => alert('Copy failed'));
});
downloadBtn.addEventListener('click', () => {
    const blob = new Blob([jsonEl.textContent], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (cityInput.value || 'weather') + '.json';
    a.click();
    URL.revokeObjectURL(a.href);
});
clearBtn.addEventListener('click', () => {
    jsonEl.textContent = '{}';
    headlineEl.textContent = '--';
    descEl.textContent = '--';
    tempEl.textContent = '--';
    feelsEl.textContent = '';
    humidityEl.textContent = '--';
    windEl.textContent = '--';
    pressureEl.textContent = '--';
    coordEl.textContent = '--';
    visibilityEl.textContent = '--';
    sunriseEl.textContent = '--';
    sunsetEl.textContent = '--';
    tzEl.textContent = '--';
    cloudsEl.textContent = '--';
    weatherIconEl.innerHTML = '';
    setStatus('cleared');
});

// interactions
searchBtn.addEventListener('click', () => { const c = cityInput.value.trim(); if (c) fetchWeather(c); });
cityInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { searchBtn.click(); } });
unitsSelect.addEventListener('change', () => { if (cityInput.value.trim()) fetchWeather(cityInput.value.trim()); });
langSelect.addEventListener('change', () => { if (cityInput.value.trim()) fetchWeather(cityInput.value.trim()); });

// initial load
fetchWeather(cityInput.value.trim());