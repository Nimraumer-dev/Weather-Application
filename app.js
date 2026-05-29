/* ─────────────────────────────────────────────
   Weather App — script.js
   Clean, readable, human-style code
   OpenWeatherMap API integration
───────────────────────────────────────────── */

const API_KEY  = "e6e08660028463c7a829b5691cf41f49";
const API_BASE = "https://api.openweathermap.org/data/2.5";
const GEO_BASE = "https://api.openweathermap.org/geo/1.0";

/* ── Icon map: OWM icon code → Meteocons SVG ── */
function getIconUrl(code) {
  const map = {
    "01d": "https://bmcdn.nl/assets/weather-icons/v3.0/fill/svg/clear-day.svg",
    "01n": "https://bmcdn.nl/assets/weather-icons/v3.0/fill/svg/clear-night.svg",
    "02d": "https://bmcdn.nl/assets/weather-icons/v3.0/fill/svg/partly-cloudy-day.svg",
    "02n": "https://bmcdn.nl/assets/weather-icons/v3.0/fill/svg/partly-cloudy-night.svg",
    "03d": "https://bmcdn.nl/assets/weather-icons/v3.0/fill/svg/cloudy.svg",
    "03n": "https://bmcdn.nl/assets/weather-icons/v3.0/fill/svg/cloudy.svg",
    "04d": "https://bmcdn.nl/assets/weather-icons/v3.0/fill/svg/overcast-day.svg",
    "04n": "https://bmcdn.nl/assets/weather-icons/v3.0/fill/svg/overcast-night.svg",
    "09d": "https://bmcdn.nl/assets/weather-icons/v3.0/fill/svg/drizzle.svg",
    "09n": "https://bmcdn.nl/assets/weather-icons/v3.0/fill/svg/drizzle.svg",
    "10d": "https://bmcdn.nl/assets/weather-icons/v3.0/fill/svg/partly-cloudy-day-rain.svg",
    "10n": "https://bmcdn.nl/assets/weather-icons/v3.0/fill/svg/partly-cloudy-night-rain.svg",
    "11d": "https://bmcdn.nl/assets/weather-icons/v3.0/fill/svg/thunderstorms-day.svg",
    "11n": "https://bmcdn.nl/assets/weather-icons/v3.0/fill/svg/thunderstorms-night.svg",
    "13d": "https://bmcdn.nl/assets/weather-icons/v3.0/fill/svg/snow.svg",
    "13n": "https://bmcdn.nl/assets/weather-icons/v3.0/fill/svg/snow.svg",
    "50d": "https://bmcdn.nl/assets/weather-icons/v3.0/fill/svg/mist.svg",
    "50n": "https://bmcdn.nl/assets/weather-icons/v3.0/fill/svg/mist.svg",
  };
  return map[code] || "https://bmcdn.nl/assets/weather-icons/v3.0/fill/svg/not-available.svg";
}

/* ── DOM shortcuts ── */
const $  = id => document.getElementById(id);
const el = {
  statusTime:   $("statusTime"),
  loaderState:  $("loaderState"),
  errorState:   $("errorState"),
  errorText:    $("errorText"),
  content:      $("content"),
  cardDate:     $("cardDate"),
  cardCondition:$("cardCondition"),
  mainWeatherIcon: $("mainWeatherIcon"),
  mainTemp:     $("mainTemp"),
  windVal:      $("windVal"),
  humidityVal:  $("humidityVal"),
  rainVal:      $("rainVal"),
  hourlyRow:    $("hourlyRow"),
  tomorrowCard: $("tomorrowCard"),
  tomorrowHourly:$("tomorrowHourly"),
  daysList:     $("daysList"),
  searchInput:  $("searchInput"),
  searchDropdown: $("searchDropdown"),
  searchClearBtn: $("searchClearBtn"),
  retryBtn:     $("retryBtn"),
  tabDot:       $("tabDot"),
  chartTooltip: $("chartTooltip"),
  chartTooltipTime: $("chartTooltipTime"),
  chartTooltipTemp: $("chartTooltipTemp"),
};

/* ── App state ── */
let currentCity = "Karachi";
let lastForecast = null;
let searchTimer  = null;
let chartData    = null;

/* ── Real-time clock ── */
function tickClock() {
  const now = new Date();
  let h = now.getHours(), m = now.getMinutes();
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  el.statusTime.textContent = `${h}:${m.toString().padStart(2,"0")}`;
}
tickClock();
setInterval(tickClock, 5000);

/* ── Theme toggle ── */
$("themeToggleBtn").addEventListener("click", () => {
  const html = document.documentElement;
  const dark = html.getAttribute("data-theme") === "dark";
  html.setAttribute("data-theme", dark ? "light" : "dark");
  // redraw chart for new colours
  if (chartData) drawWaveChart(chartData.labels, chartData.temps);
});

/* ── Tab switching ── */
document.querySelectorAll(".tab").forEach((btn, i) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    const tab = btn.getAttribute("data-tab");
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.add("hidden"));
    $(`panel-${tab}`).classList.remove("hidden");
    // move indicator dot
    const tabsRow  = document.querySelector(".tabs-row");
    const tabW     = tabsRow.offsetWidth / 3;
    el.tabDot.style.left = (tabW * i + tabW / 2 - 2.5) + "px";
  });
});

/* ── Search ── */
$("searchToggleBtn") && null; // handled above via themeToggleBtn

el.searchInput.addEventListener("input", () => {
  const q = el.searchInput.value.trim();
  if (!q) { el.searchDropdown.innerHTML = ""; return; }
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => doGeoSearch(q), 480);
});

el.searchClearBtn.addEventListener("click", () => {
  el.searchInput.value = "";
  el.searchDropdown.innerHTML = "";
});

async function doGeoSearch(query) {
  try {
    const r = await fetch(`${GEO_BASE}/direct?q=${encodeURIComponent(query)}&limit=5&appid=${API_KEY}`);
    const list = await r.json();
    el.searchDropdown.innerHTML = "";
    if (!list.length) {
      const d = document.createElement("div");
      d.className = "sdr-item";
      d.textContent = "No results found";
      el.searchDropdown.appendChild(d);
      return;
    }
    list.forEach(place => {
      const d = document.createElement("div");
      d.className = "sdr-item";
      d.textContent = [place.name, place.state, place.country].filter(Boolean).join(", ");
      d.addEventListener("click", () => {
        el.searchInput.value = "";
        el.searchDropdown.innerHTML = "";
        currentCity = place.name;
        loadByCoords(place.lat, place.lon, place.name, place.country);
      });
      el.searchDropdown.appendChild(d);
    });
  } catch(_) {}
}

/* ── Retry ── */
el.retryBtn.addEventListener("click", () => startLoad(currentCity));

/* ── Date helpers ── */
function dateStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split("T")[0];
}
function dayName(dtStr) {
  const days = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  return days[new Date(dtStr + "T12:00:00").getDay()];
}
function fmtHour(unix) {
  const d = new Date(unix * 1000);
  let h = d.getHours();
  const ap = h >= 12 ? "pm" : "am";
  h = h % 12 || 12;
  return `${h} ${ap}`;
}
function fmtFullDate(unix) {
  const d = new Date(unix * 1000);
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const days   = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  return `${d.getDate().toString().padStart(2,"0")} ${months[d.getMonth()]} ${d.getFullYear()}`;
}
function cap(s) { return s ? s[0].toUpperCase() + s.slice(1) : ""; }

/* ── UI state helpers ── */
function showLoader() {
  el.loaderState.classList.remove("hidden");
  el.errorState.classList.add("hidden");
  el.content.classList.add("hidden");
}
function showError(msg) {
  el.loaderState.classList.add("hidden");
  el.errorState.classList.remove("hidden");
  el.content.classList.add("hidden");
  el.errorText.textContent = msg || "Something went wrong.";
}
function showContent() {
  el.loaderState.classList.add("hidden");
  el.errorState.classList.add("hidden");
  el.content.classList.remove("hidden");
}

/* ── Entry point ── */
function startLoad(city) {
  showLoader();
  fetch(`${API_BASE}/weather?q=${encodeURIComponent(city)}&units=metric&appid=${API_KEY}`)
    .then(r => { if (!r.ok) throw new Error("City not found"); return r.json(); })
    .then(data => loadByCoords(data.coord.lat, data.coord.lon, data.name, data.sys.country, data))
    .catch(err => showError(err.message));
}

async function loadByCoords(lat, lon, cityName, country, currentData) {
  showLoader();
  try {
    if (!currentData) {
      const r = await fetch(`${API_BASE}/weather?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`);
      if (!r.ok) throw new Error("Failed to fetch weather");
      currentData = await r.json();
    }
    const fr = await fetch(`${API_BASE}/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`);
    if (!fr.ok) throw new Error("Failed to fetch forecast");
    const forecast = await fr.json();

    lastForecast = forecast;
    currentCity  = cityName || currentData.name;

    renderAll(currentData, forecast, cityName, country);
    showContent();
  } catch(err) {
    showError(err.message);
  }
}

/* ── Master render ── */
function renderAll(current, forecast, cityName, country) {
  // Header greeting could be updated with city but ref keeps the name
  // Date + condition on card
  el.cardDate.textContent      = fmtFullDate(current.dt);
  el.cardCondition.textContent = cap(current.weather[0].description);
  el.mainWeatherIcon.src       = getIconUrl(current.weather[0].icon);
  el.mainWeatherIcon.alt       = current.weather[0].description;
  el.mainTemp.textContent      = Math.round(current.main.temp);

  // Stats
  el.windVal.textContent     = Math.round(current.wind.speed) + " m/s";
  el.humidityVal.textContent = current.main.humidity + "%";
  const rainPct = forecast.list[0] ? Math.round((forecast.list[0].pop || 0) * 100) : 0;
  el.rainVal.textContent     = rainPct + "%";

  // Today's hourly
  buildHourly(el.hourlyRow, forecast.list, 0);

  // Wave chart
  buildChartData(forecast.list, 0);

  // Tomorrow
  buildTomorrow(forecast);

  // Next 3 days
  buildNext3(forecast);

  // Tab dot init position
  const tabsRow = document.querySelector(".tabs-row");
  const tabW    = tabsRow.offsetWidth / 3;
  el.tabDot.style.left = (tabW / 2 - 2.5) + "px";
}

/* ── Hourly row ── */
function buildHourly(container, list, dayOffset) {
  container.innerHTML = "";
  const target = dateStr(dayOffset);
  const slots  = list.filter(s => s.dt_txt.startsWith(target));
  if (!slots.length) {
    container.innerHTML = `<p style="color:var(--txt-muted);font-size:0.8rem;padding:4px">No data</p>`;
    return;
  }
  slots.forEach((slot, i) => {
    const pill = document.createElement("div");
    pill.className = "hour-pill" + (i === 0 ? " active" : "");

    const timeEl = document.createElement("div");
    timeEl.className = "hour-time";
    timeEl.textContent = i === 0 ? "Now" : fmtHour(slot.dt);

    const icoWrap = document.createElement("div");
    icoWrap.className = "hour-ico";
    const img = document.createElement("img");
    img.src = getIconUrl(slot.weather[0].icon);
    img.alt = slot.weather[0].description;
    icoWrap.appendChild(img);

    const tmpEl = document.createElement("div");
    tmpEl.className = "hour-temp";
    tmpEl.textContent = Math.round(slot.main.temp) + "°";

    pill.appendChild(timeEl);
    pill.appendChild(icoWrap);
    pill.appendChild(tmpEl);
    container.appendChild(pill);

    pill.addEventListener("click", () => {
      container.querySelectorAll(".hour-pill").forEach(p => p.classList.remove("active"));
      pill.classList.add("active");
    });
  });
}

/* ── Wave chart ── */
function buildChartData(list, dayOffset) {
  const target = dateStr(dayOffset);
  const slots  = list.filter(s => s.dt_txt.startsWith(target));
  if (!slots.length) return;
  const labels = slots.map(s => fmtHour(s.dt));
  const temps  = slots.map(s => Math.round(s.main.temp));
  chartData = { labels, temps };
  drawWaveChart(labels, temps);
}

function drawWaveChart(labels, temps) {
  const canvas = $("waveChart");
  if (!canvas) return;
  const isDark  = document.documentElement.getAttribute("data-theme") === "dark";
  const W       = canvas.parentElement.clientWidth || 340;
  const H       = 130;
  canvas.width  = W;
  canvas.height = H;
  const ctx     = canvas.getContext("2d");
  ctx.clearRect(0, 0, W, H);

  if (!temps.length) return;

  const padL = 16, padR = 16, padT = 28, padB = 28;
  const cW   = W - padL - padR;
  const cH   = H - padT - padB;
  const n    = temps.length;
  const minT = Math.min(...temps) - 2;
  const maxT = Math.max(...temps) + 2;
  const rng  = maxT - minT || 1;

  const xOf = i => padL + (i / (n - 1)) * cW;
  const yOf = t => padT + cH - ((t - minT) / rng) * cH;

  // Control points for smooth bezier
  function cp(pts) {
    const cps = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i+1][0]) / 2;
      cps.push([mx, pts[i][1]], [mx, pts[i+1][1]]);
    }
    return cps;
  }
  const pts = temps.map((t, i) => [xOf(i), yOf(t)]);
  const cps = cp(pts);

  // Fill
  const grad = ctx.createLinearGradient(0, padT, 0, H);
  grad.addColorStop(0, isDark ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.07)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < pts.length - 1; i++) {
    ctx.bezierCurveTo(cps[i*2][0], cps[i*2][1], cps[i*2+1][0], cps[i*2+1][1], pts[i+1][0], pts[i+1][1]);
  }
  ctx.lineTo(pts[n-1][0], H);
  ctx.lineTo(pts[0][0], H);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Line
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < pts.length - 1; i++) {
    ctx.bezierCurveTo(cps[i*2][0], cps[i*2][1], cps[i*2+1][0], cps[i*2+1][1], pts[i+1][0], pts[i+1][1]);
  }
  ctx.strokeStyle = isDark ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.40)";
  ctx.lineWidth   = 2;
  ctx.lineJoin    = "round";
  ctx.stroke();

  // Hour labels on x axis
  ctx.font      = `10px Figtree, sans-serif`;
  ctx.fillStyle = isDark ? "rgba(255,255,255,0.30)" : "rgba(0,0,0,0.28)";
  ctx.textAlign = "center";
  labels.forEach((lbl, i) => {
    ctx.fillText(lbl, xOf(i), H - 8);
  });

  // Dots + interactive tooltip
  const chartCard = $("chartCard");
  // Remove old listener by cloning canvas
  const newCanvas = canvas.cloneNode(false);
  newCanvas.id = "waveChart";
  canvas.parentNode.replaceChild(newCanvas, canvas);
  const ctx2 = newCanvas.getContext("2d");

  // Redraw on new canvas
  ctx2.clearRect(0,0,W,H);
  // (re-run same draw but targeted at ctx2)
  redrawChart(ctx2, pts, cps, grad, n, temps, labels, H, W, padT, isDark, xOf, yOf);

  // Dots — draw active dot (middle one by default)
  let activeIdx = Math.floor(n / 2);
  function drawDots(activeI) {
    pts.forEach(([x,y], i) => {
      ctx2.beginPath();
      ctx2.arc(x, y, i === activeI ? 5.5 : 3.5, 0, Math.PI*2);
      if (i === activeI) {
        ctx2.fillStyle   = isDark ? "#1c1c1e" : "#ffffff";
        ctx2.strokeStyle = isDark ? "rgba(255,255,255,0.70)" : "rgba(0,0,0,0.65)";
        ctx2.lineWidth   = 2;
        ctx2.fill();
        ctx2.stroke();
        // tooltip
        el.chartTooltipTime.textContent = labels[i];
        el.chartTooltipTemp.textContent = temps[i] + "°";
        el.chartTooltip.classList.add("show");
      } else {
        ctx2.fillStyle = isDark ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.18)";
        ctx2.fill();
      }
    });
  }
  drawDots(activeIdx);

  // Touch / click interaction
  newCanvas.addEventListener("click", e => {
    const rect = newCanvas.getBoundingClientRect();
    const mx   = (e.clientX - rect.left) * (W / rect.width);
    let closest = 0, minDist = Infinity;
    pts.forEach(([x], i) => {
      const d = Math.abs(mx - x);
      if (d < minDist) { minDist = d; closest = i; }
    });
    activeIdx = closest;
    ctx2.clearRect(0,0,W,H);
    redrawChart(ctx2, pts, cps, grad, n, temps, labels, H, W, padT, isDark, xOf, yOf);
    drawDots(activeIdx);
  });
}

function redrawChart(ctx, pts, cps, grad, n, temps, labels, H, W, padT, isDark, xOf, yOf) {
  // Fill
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < pts.length - 1; i++) {
    ctx.bezierCurveTo(cps[i*2][0], cps[i*2][1], cps[i*2+1][0], cps[i*2+1][1], pts[i+1][0], pts[i+1][1]);
  }
  ctx.lineTo(pts[n-1][0], H);
  ctx.lineTo(pts[0][0], H);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
  // Line
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < pts.length - 1; i++) {
    ctx.bezierCurveTo(cps[i*2][0], cps[i*2][1], cps[i*2+1][0], cps[i*2+1][1], pts[i+1][0], pts[i+1][1]);
  }
  ctx.strokeStyle = isDark ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.40)";
  ctx.lineWidth   = 2;
  ctx.lineJoin    = "round";
  ctx.stroke();
  // Labels
  ctx.font      = `10px Figtree, sans-serif`;
  ctx.fillStyle = isDark ? "rgba(255,255,255,0.30)" : "rgba(0,0,0,0.28)";
  ctx.textAlign = "center";
  labels.forEach((lbl, i) => { ctx.fillText(lbl, xOf(i), H - 8); });
}

/* ── Tomorrow panel ── */
function buildTomorrow(forecast) {
  const tomStr  = dateStr(1);
  const slots   = forecast.list.filter(s => s.dt_txt.startsWith(tomStr));
  if (!slots.length) { el.tomorrowCard.innerHTML = `<p style="color:var(--txt-muted);padding:12px">No data</p>`; return; }

  const temps   = slots.map(s => s.main.temp);
  const hi      = Math.round(Math.max(...temps));
  const lo      = Math.round(Math.min(...temps));
  const mid     = slots[Math.floor(slots.length / 2)];
  const cond    = cap(mid.weather[0].description);
  const icon    = getIconUrl(mid.weather[0].icon);
  const rain    = Math.round((mid.pop || 0) * 100);
  const wind    = Math.round(mid.wind.speed);
  const humidity= mid.main.humidity;
  const days    = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  const tom     = new Date(); tom.setDate(tom.getDate() + 1);
  const tName   = days[tom.getDay()];

  el.tomorrowCard.innerHTML = `
    <div class="sec-left">
      <div class="sec-day">${tName}</div>
      <div class="sec-cond">${cond}</div>
      <div class="sec-stats">
        <div class="sec-stat"><strong>${wind} m/s</strong><span>Wind</span></div>
        <div class="sec-stat"><strong>${humidity}%</strong><span>Humidity</span></div>
        <div class="sec-stat"><strong>${rain}%</strong><span>Rain</span></div>
      </div>
    </div>
    <div class="sec-right">
      <div class="sec-icon"><img src="${icon}" alt="${cond}" /></div>
      <div class="sec-temp">${hi}° / ${lo}°</div>
    </div>
  `;

  buildHourly(el.tomorrowHourly, forecast.list, 1);
}

/* ── Next 3 days ── */
function buildNext3(forecast) {
  el.daysList.innerHTML = "";
  const today = dateStr(0);
  const tom   = dateStr(1);

  // Group forecast slots by date
  const grouped = {};
  forecast.list.forEach(s => {
    const d = s.dt_txt.split(" ")[0];
    if (!grouped[d]) grouped[d] = [];
    grouped[d].push(s);
  });

  const nextDates = Object.keys(grouped)
    .filter(d => d !== today && d !== tom)
    .sort()
    .slice(0, 3);

  if (!nextDates.length) {
    el.daysList.innerHTML = `<p style="color:var(--txt-muted);font-size:0.82rem">No data available</p>`;
    return;
  }

  const dayNames = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];

  nextDates.forEach(d => {
    const slots = grouped[d];
    const temps = slots.map(s => s.main.temp);
    const hi    = Math.round(Math.max(...temps));
    const lo    = Math.round(Math.min(...temps));
    const mid   = slots[Math.floor(slots.length / 2)];
    const cond  = cap(mid.weather[0].description);
    const icon  = getIconUrl(mid.weather[0].icon);
    const name  = dayNames[new Date(d + "T12:00:00").getDay()];

    const row = document.createElement("div");
    row.className = "day-row";
    row.innerHTML = `
      <span class="day-name">${name}</span>
      <div class="day-icon"><img src="${icon}" alt="${cond}" /></div>
      <span class="day-cond">${cond}</span>
      <span class="day-temp">${hi}° <span class="lo">/ ${lo}°</span></span>
    `;
    el.daysList.appendChild(row);
  });
}

/* ── Boot ── */
startLoad(currentCity);