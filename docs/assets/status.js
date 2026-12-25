import { validate, ready, recovered } from "./config.js";

const $ = id => document.getElementById(id);
const raw = "https://raw.githubusercontent.com/STA-Cloud-Dev/STACloud_Maintain/main/docs/maintenance.json";
const local = !["maintain.stacloud.eu.cc", "sta-cloud-dev.github.io"].includes(location.hostname);
const copy = {
  vi: {
    center: "Trạng thái hệ thống", portal: "Vào Portal", refresh: "Kiểm tra lại",
    services: "Trạng thái dịch vụ", log: "Nhật ký cập nhật", cancel: "Ở lại trang",
    maintenance: "Đang bảo trì", operational: "Hoạt động", degraded: "Hiệu năng giảm",
    outage: "Gián đoạn", unknown: "Chưa xác định",
    titles: { maintenance: "Website đang bảo trì", operational: "Hệ thống hoạt động bình thường",
      degraded: "Một số dịch vụ đang chậm", outage: "Dịch vụ bị gián đoạn", unknown: "Chưa rõ trạng thái hệ thống" },
    empty: "Chưa có cập nhật nào. Trang sẽ tự kiểm tra mỗi 30 giây.",
    checked: "Đã kiểm tra lúc", updated: "Cập nhật lúc", eta: "Dự kiến hoàn tất",
    late: "Đã qua giờ dự kiến. Đang chờ thông báo mới.",
    fallback: "Đang hiển thị bản dự phòng từ GitHub Raw. Thông tin có thể đã cũ.",
    error: "Không thể cập nhật trạng thái. Trang sẽ tự thử lại sau 30 giây.",
    stale: "Không thể làm mới. Dữ liệu bên dưới là lần kiểm tra thành công gần nhất.",
    redirect: "Tự chuyển đến Portal sau", seconds: "giây", theme: "Đổi giao diện",
    notify: "Báo khi khôi phục", enabled: "Tắt thông báo", blocked: "Không thể bật thông báo",
    loading: "Đang kiểm tra…", detail: "Xem trạng thái từng dịch vụ bên dưới.", maintenanceText: "Website STA Cloud đang được nâng cấp. Bạn có thể theo dõi tình trạng từng dịch vụ bên dưới hoặc truy cập trực tiếp Portal."
  },
  en: {
    center: "System status", portal: "Open Portal", refresh: "Check again",
    services: "Service status", log: "Update log", cancel: "Stay here",
    maintenance: "Maintenance", operational: "Operational", degraded: "Degraded",
    outage: "Outage", unknown: "Unknown",
    titles: { maintenance: "Website under maintenance", operational: "Systems operational",
      degraded: "Some services are slow", outage: "Service disruption", unknown: "System status unavailable" },
    empty: "No updates yet. This page checks for changes every 30 seconds.",
    checked: "Last checked", updated: "Updated", eta: "Estimated completion",
    late: "The estimate has passed. Waiting for an update.",
    fallback: "Showing the GitHub Raw backup. Information may be out of date.",
    error: "Status unavailable. Retrying in 30 seconds.",
    stale: "Refresh failed. Showing the last successful check.",
    redirect: "Opening Portal in", seconds: "seconds", theme: "Toggle theme",
    notify: "Notify on recovery", enabled: "Disable notifications", blocked: "Notifications unavailable",
    loading: "Checking…", detail: "See individual service status below.", maintenanceText: "The STA Cloud website is being upgraded. Check individual services below or visit the Portal directly."
  }
};

function preference(key, value) {
  try {
    if (value) localStorage.setItem(key, value);
    return localStorage.getItem(key);
  } catch { return null; }
}

let lang = (preference("stacloud-language") || navigator.language).startsWith("vi") ? "vi" : "en";
let light = preference("sta-theme") === "light";
let data, previous, checked, warning, redirectAt, busy, notify, blocked;
const t = () => copy[lang];
const date = value => new Date(value).toLocaleString(lang === "vi" ? "vi-VN" : "en-GB",
  {dateStyle: "short", timeStyle: "medium", timeZone: "Asia/Ho_Chi_Minh"}) + " (UTC+7)";

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function state(node, status) {
  node.dataset.status = status;
  node.className = "state";
  node.textContent = t()[status];
}

function render() {
  const c = t();
  document.documentElement.lang = lang;
  document.documentElement.classList.toggle("light", light);
  document.querySelectorAll("[data-copy]").forEach(node => node.textContent = c[node.dataset.copy]);
  $("lang").textContent = lang === "vi" ? "VI / EN" : "EN / VI";
  $("lang").ariaLabel = lang === "vi" ? "Switch to English" : "Chuyển sang tiếng Việt";
  $("theme").ariaLabel = c.theme;
  $("theme").textContent = light ? "☾" : "☼";
  const status = data?.status || "unknown";
  state($("label"), status);
  if (!data && !warning) $("label").textContent = c.center;
  $("title").textContent = !data && !warning ? c.loading : c.titles[status];
  document.title = $("title").textContent + " · STA Cloud";
  $("message").textContent = data ? data.message?.[lang] || (status === "maintenance" ? c.maintenanceText : c.detail) : "";
  $("warning").textContent = c[warning] || "";
  $("checked").textContent = checked ? c.checked + " " + date(checked) : "";
  if (data?.updatedAt && data.timeline.length) $("checked").textContent = c.updated + " " + date(data.updatedAt);
  $("services").replaceChildren(...Object.entries(data?.services || {}).map(([name, value]) => {
    const row = element("li", name);
    const badge = element("span", "");
    state(badge, value);
    row.append(badge);
    return row;
  }));
  const entries = [...(data?.timeline || [])].sort((a,b) => Date.parse(b.at) - Date.parse(a.at));
  if (!entries.length && data) entries.push({ at: data.updatedAt, [lang]: data.message?.[lang] || c.empty });
  $("log").replaceChildren(...entries.map(item => {
    const row = element("li", "");
    if (item.at) {
      const time = element("time", c.updated + " " + date(item.at));
      time.dateTime = item.at;
      row.append(time);
    }
    row.append(item.at ? item[lang] : c.empty);
    return row;
  }));
  $("notify").hidden = !("Notification" in window) || !data || ready(data);
  $("notify").textContent = blocked ? c.blocked : notify ? c.enabled : c.notify;
  tick();
}

function tick() {
  const c = t();
  $("eta").hidden = !data?.eta || data.status === "operational";
  if (!$("eta").hidden) {
    const remaining = Math.ceil((Date.parse(data.eta) - Date.now()) / 1000);
    const clock = [Math.floor(remaining / 3600), Math.floor(remaining / 60) % 60, remaining % 60]
      .map(value => String(value).padStart(2, "0")).join(":");
    $("eta").textContent = remaining > 0 ? c.eta + " · " + date(data.eta) + " · " + clock : c.late;
  }
  $("redirect").hidden = !redirectAt;
  if (!redirectAt) return;
  const seconds = Math.ceil((redirectAt - Date.now()) / 1000);
  $("redirect").firstElementChild.textContent = [c.redirect, seconds, c.seconds].join(" ");
  if (seconds <= 0 && !busy) {
    redirectAt = null;
    location.replace(document.querySelector(".primary").href);
  }
}

async function read(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url + "?v=" + Date.now(), {cache: "no-store", signal: controller.signal});
    if (!response.ok) throw new Error(String(response.status));
    return validate(await response.json());
  } finally { clearTimeout(timer); }
}

async function refresh() {
  if (busy) return;
  busy = true;
  $("refresh").disabled = true;
  $("refresh").lastElementChild.textContent = t().loading;
  try {
    let next;
    try {
      // Pages serves the validated deployment. Raw can return stale JSON with HTTP 200.
      next = await read("maintenance.json");
      warning = null;
    } catch (error) {
      if (local || previous) throw error;
      next = await read(raw);
      warning = "fallback";
    }
    data = next;
    checked = Date.now();
    if (warning || !ready(data) || !data.autoRedirect) redirectAt = null;
    if (!warning && recovered(previous, data)) {
      if (notify) {
        try { new Notification("STA Cloud", {body: t().titles.operational}); }
        catch { blocked = true; }
        notify = false;
      }
      if (data.autoRedirect && !document.hidden) redirectAt = Date.now() + 5000;
    }
    if (!warning) previous = data;
  } catch {
    warning = data ? "stale" : "error";
    redirectAt = null;
  } finally {
    busy = false;
    $("refresh").disabled = false;
    render();
  }
}

$("lang").onclick = () => {
  lang = lang === "vi" ? "en" : "vi";
  preference("stacloud-language", lang);
  render();
};
$("theme").onclick = () => {
  light = !light;
  preference("sta-theme", light ? "light" : "dark");
  render();
};
$("notify").onclick = async () => {
  try {
    notify = !notify && await Notification.requestPermission() === "granted";
    blocked = Notification.permission !== "granted";
  } catch { blocked = true; }
  render();
};
$("cancel").onclick = () => { redirectAt = null; tick(); };
$("refresh").onclick = refresh;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) redirectAt = null;
  else refresh();
});
render();
refresh();
setInterval(tick, 1000);
setInterval(refresh, 30000);
