const REFRESH_SECONDS = 5 * 60;

const rows = document.querySelector("#volume-rows");
const refreshButton = document.querySelector("#refresh-button");
const countdown = document.querySelector("#countdown");
const lastUpdated = document.querySelector("#last-updated");
const notice = document.querySelector("#notice");
const marketStatus = document.querySelector("#market-status");
const statusDot = document.querySelector("#status-dot");

let secondsRemaining = REFRESH_SECONDS;
let fetching = false;

const priceFormatter = new Intl.NumberFormat("en-SG", {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});

const compactFormatter = new Intl.NumberFormat("en-SG", {
  notation: "compact",
  maximumFractionDigits: 2,
});

const signed = (value, suffix = "") => {
  const number = Number(value) || 0;
  return `${number > 0 ? "+" : ""}${priceFormatter.format(number)}${suffix}`;
};

const movementClass = (value) => value > 0 ? "positive" : value < 0 ? "negative" : "neutral";

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;",
  })[char]);
}

function renderStocks(stocks) {
  rows.innerHTML = stocks.map((stock, index) => {
    const movement = movementClass(stock.change);
    return `<tr>
      <td class="rank">${String(index + 1).padStart(2, "0")}</td>
      <td><div class="counter"><span class="counter-code">${escapeHtml(stock.code)}</span><span class="counter-name">${escapeHtml(stock.name)}</span></div></td>
      <td class="numeric">${priceFormatter.format(stock.last)}</td>
      <td class="numeric ${movement}">${signed(stock.change)}</td>
      <td class="numeric ${movement}">${signed(stock.changePercent, "%")}</td>
      <td class="numeric volume">${compactFormatter.format(stock.volume)}</td>
      <td class="numeric optional">$${compactFormatter.format(stock.value)}</td>
    </tr>`;
  }).join("");
}

function updateMarketStatus() {
  const parts = new Intl.DateTimeFormat("en-SG", {
    timeZone: "Asia/Singapore", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date()).reduce((result, part) => ({ ...result, [part.type]: part.value }), {});
  const minutes = Number(parts.hour) * 60 + Number(parts.minute);
  const weekday = !["Sat", "Sun"].includes(parts.weekday);
  const open = weekday && ((minutes >= 9 * 60 && minutes < 12 * 60) || (minutes >= 13 * 60 && minutes < 17 * 60 + 16));
  marketStatus.textContent = open ? "Market open" : "Market closed";
  statusDot.classList.toggle("open", open);
}

async function loadVolume() {
  if (fetching) return;
  fetching = true;
  refreshButton.disabled = true;
  refreshButton.classList.add("is-loading");
  notice.hidden = true;

  try {
    const response = await fetch("/api/volume", { cache: "no-store" });
    const isJson = response.headers.get("content-type")?.includes("application/json");
    if (!isJson) throw new Error("Market data is unavailable.");
    const payload = await response.json();
    if (!response.ok || !Array.isArray(payload.stocks)) throw new Error(payload.error || "Market data is unavailable.");
    renderStocks(payload.stocks);
    lastUpdated.textContent = new Intl.DateTimeFormat("en-SG", {
      timeZone: "Asia/Singapore", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit",
    }).format(new Date(payload.updatedAt)) + " SGT";
    secondsRemaining = REFRESH_SECONDS;
  } catch (error) {
    if (!rows.querySelector(".counter")) rows.innerHTML = '<tr class="loading-row"><td colspan="7">Unable to load market data right now.</td></tr>';
    notice.textContent = `${error.message} The board will try again automatically.`;
    notice.hidden = false;
  } finally {
    fetching = false;
    refreshButton.disabled = false;
    refreshButton.classList.remove("is-loading");
  }
}

function tick() {
  secondsRemaining -= 1;
  if (secondsRemaining <= 0) {
    secondsRemaining = REFRESH_SECONDS;
    loadVolume();
  }
  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;
  countdown.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

refreshButton.addEventListener("click", loadVolume);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && secondsRemaining < REFRESH_SECONDS - 60) loadVolume();
});

updateMarketStatus();
loadVolume();
setInterval(tick, 1000);
setInterval(updateMarketStatus, 60 * 1000);
