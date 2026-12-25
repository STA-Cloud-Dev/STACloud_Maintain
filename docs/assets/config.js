const statuses = ["unknown", "maintenance", "operational", "degraded", "outage"];
const validText = value => typeof value === "string" && value.trim().length > 0;
const bilingual = value => validText(value?.vi) && validText(value?.en);
const timestamp = value => validText(value) &&
  /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?(Z|[+-]\d\d:\d\d)$/.test(value) &&
  Number.isFinite(Date.parse(value));

export function validate(data) {
  if (!statuses.includes(data?.status) ||
      typeof data.autoRedirect !== "boolean" ||
      !(data.message === null || bilingual(data.message)) ||
      ![data.eta, data.updatedAt].every(value => value === null || timestamp(value)) ||
      !statuses.includes(data.services?.Portal) ||
      !Object.entries(data.services).every(([key, value]) => validText(key) && statuses.includes(value)) ||
      !Array.isArray(data.timeline) ||
      !data.timeline.every(item => bilingual(item) && timestamp(item.at))) {
    throw new Error("Invalid maintenance.json");
  }
  return data;
}

export const ready = data => data?.status === "operational" && data.services.Portal === "operational";

export function recovered(previous, current) {
  return previous && !["unknown", "operational"].includes(previous.status) && ready(current);
}
