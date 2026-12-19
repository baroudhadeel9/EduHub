// Helper to get current date string (YYYY-MM-DD) strictly in Asia/Gaza timezone
export function getGazaTodayDateString(): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Gaza",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return getLocalDateString(0);
  }
}

// Helper to get calendar parts strictly in Asia/Gaza timezone
function getGazaDateParts(date: Date): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  dayOfWeek: number;
  dateStr: string;
  timeStr: string;
} {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Gaza",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    weekday: "short",
  });
  const parts = dtf.formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== "literal") map[p.type] = p.value;
  }
  const year = Number(map.year);
  const month = Number(map.month);
  const day = Number(map.day);
  const hour = Number(map.hour) % 24;
  const minute = Number(map.minute);
  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const dayOfWeek = weekdayMap[map.weekday] ?? new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const timeStr = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  return { year, month, day, hour, minute, dayOfWeek, dateStr, timeStr };
}

// Helper to get local/Gaza calendar date string YYYY-MM-DD (safe against UTC shift on YYYY-MM-DD inputs)
export function getLocalDateString(offsetDays: number = 0, baseDateStr?: string): string {
  let baseUtc: Date;
  if (baseDateStr) {
    const clean = cleanBookingDate(baseDateStr);
    const m = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) {
      baseUtc = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    } else {
      const parsed = new Date(baseDateStr);
      if (isNaN(parsed.getTime())) return getGazaTodayDateString();
      const g = getGazaDateParts(parsed);
      baseUtc = new Date(Date.UTC(g.year, g.month - 1, g.day));
    }
  } else {
    const g = getGazaDateParts(new Date());
    baseUtc = new Date(Date.UTC(g.year, g.month - 1, g.day));
  }
  baseUtc.setUTCDate(baseUtc.getUTCDate() + offsetDays);
  const year = baseUtc.getUTCFullYear();
  const month = String(baseUtc.getUTCMonth() + 1).padStart(2, "0");
  const day = String(baseUtc.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Helper to clean booking date (strips T00:00:00.000000Z or trailing zeros/Z)
export function cleanBookingDate(dateStr?: string): string {
  if (!dateStr) return "";
  const s = String(dateStr).trim();
  if (s.includes("T")) {
    return s.split("T")[0];
  }
  if (s.includes(" ")) {
    return s.split(" ")[0];
  }
  return s.replace(/\.0+Z?$/i, "").replace(/Z$/i, "");
}

// Helper to format booking date with day name in Arabic (e.g., "الثلاثاء، 2026-11-03")
export function formatBookingDayAndDate(dateStr?: string, isRTL: boolean = true): {
  dayName: string;
  cleanDate: string;
  formattedWithDay: string;
} {
  const clean = cleanBookingDate(dateStr);
  if (!clean) return { dayName: "", cleanDate: "", formattedWithDay: "" };

  try {
    const parts = clean.split("-");
    if (parts.length !== 3) return { dayName: "", cleanDate: clean, formattedWithDay: clean };
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    const day = parseInt(parts[2], 10);
    const d = new Date(Date.UTC(y, m - 1, day));
    if (isNaN(d.getTime())) return { dayName: "", cleanDate: clean, formattedWithDay: clean };
    const dayOfWeek = d.getUTCDay();
    const arDayNames = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
    const enDayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const dayName = isRTL ? arDayNames[dayOfWeek] : enDayNames[dayOfWeek];
    return {
      dayName: dayName || "",
      cleanDate: clean,
      formattedWithDay: dayName ? (isRTL ? `${dayName}، ${clean}` : `${dayName}, ${clean}`) : clean,
    };
  } catch {
    return { dayName: "", cleanDate: clean, formattedWithDay: clean };
  }
}

// Helper to format time into 12-hour format with Arabic AM/PM (e.g., "13:00" -> "1 م", "08:00" -> "8 ص")
export function formatHour12(timeStr?: string): string {
  if (!timeStr) return "";
  const clean = String(timeStr).trim().replace(/[A-Za-z]/g, "");
  const parts = clean.split(":");
  let hour = parseInt(parts[0], 10);
  if (isNaN(hour)) return timeStr;
  const minute = parts[1] && parts[1].length >= 2 ? parts[1].slice(0, 2) : "00";
  const period = hour >= 12 ? "م" : "ص";
  if (hour > 12) hour -= 12;
  if (hour === 0) hour = 12;
  return minute === "00" ? `${hour} ${period}` : `${hour}:${minute} ${period}`;
}

// Helper to format booking creation timestamp without raw ISO zeros or Z
export function formatBookingCreatedAt(dateStr?: string, isRTL: boolean = true): string {
  if (!dateStr) return isRTL ? "حجز مباشر" : "Direct";
  try {
    const cleanStr = String(dateStr).trim();
    const d = new Date(cleanStr);
    if (isNaN(d.getTime())) {
      return cleanBookingDate(cleanStr);
    }
    const g = getGazaDateParts(d);
    let hours = g.hour;
    const minutes = String(g.minute).padStart(2, "0");
    const period = hours >= 12 ? (isRTL ? "م" : "PM") : (isRTL ? "ص" : "AM");
    if (hours > 12) hours -= 12;
    if (hours === 0) hours = 12;

    const timeFormatted = `${hours}:${minutes} ${period}`;
    return `${g.dateStr} (${timeFormatted})`;
  } catch {
    return cleanBookingDate(dateStr);
  }
}

export interface AllowedWeekDate {
  date: string; // "YYYY-MM-DD"
  dayNameAr: string; // "السبت", "الأحد", etc.
  dayNameEn: string; // "Saturday", "Sunday", etc.
  dayNumber: number; // 31
  monthNumber: number; // 10
  formattedShort: string; // "31/10"
  fullLabelAr: string; // "السبت (31/10)"
  fullLabelEn: string; // "Saturday (31/10)"
  isToday: boolean;
  isPast: boolean;
  isFuture: boolean;
  isNextWeek?: boolean;
}

/**
 * Returns strictly the allowed dates of the week where members can book and attend.
 * EduHub working days: Saturday to Thursday (Friday is day-off / closed).
 * Next week's allowed days unlock every Thursday at 21:00 (9:00 PM) and stay open through Friday.
 */
export function getAllowedWeekDates(
  referenceDate?: Date,
  alwaysIncludeNextWeek: boolean = false
): {
  currentWeek: AllowedWeekDate[];
  nextWeek: AllowedWeekDate[];
  allAllowed: AllowedWeekDate[];
  defaultDate: string;
} {
  const now = referenceDate ? new Date(referenceDate) : new Date();
  const gazaNow = getGazaDateParts(now);
  const dayOfWeek = gazaNow.dayOfWeek; // 0 = Sun, 1 = Mon, ..., 5 = Fri, 6 = Sat
  const currentTimeStr = gazaNow.timeStr;
  const todayUtcMs = Date.UTC(gazaNow.year, gazaNow.month - 1, gazaNow.day);

  // In Gaza/Arab working week, work week starts on Saturday (day 6)
  const daysSinceSaturday = (dayOfWeek + 1) % 7;
  const currentSaturdayUtc = new Date(todayUtcMs);
  currentSaturdayUtc.setUTCDate(currentSaturdayUtc.getUTCDate() - daysSinceSaturday);

  const arDayNames = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  const enDayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  const buildWeekDays = (startSatUtc: Date, isNextWeek: boolean = false): AllowedWeekDate[] => {
    const list: AllowedWeekDate[] = [];
    // 6 working days: Saturday (0) through Thursday (5). Day 6 (Friday) is day-off!
    for (let i = 0; i < 6; i++) {
      const cur = new Date(startSatUtc.getTime());
      cur.setUTCDate(startSatUtc.getUTCDate() + i);

      const y = cur.getUTCFullYear();
      const mo = cur.getUTCMonth() + 1;
      const dayNum = cur.getUTCDate();
      const m = String(mo).padStart(2, "0");
      const d = String(dayNum).padStart(2, "0");
      const dateStr = `${y}-${m}-${d}`;

      const curDayIndex = cur.getUTCDay();
      const dayNameAr = arDayNames[curDayIndex];
      const dayNameEn = enDayNames[curDayIndex];
      const curMs = cur.getTime();
      const isToday = curMs === todayUtcMs;
      const isPast = curMs < todayUtcMs;
      const isFuture = curMs > todayUtcMs;

      list.push({
        date: dateStr,
        dayNameAr,
        dayNameEn,
        dayNumber: dayNum,
        monthNumber: mo,
        formattedShort: `${dayNum}/${mo}`,
        fullLabelAr: `${dayNameAr} (${dayNum}/${mo})`,
        fullLabelEn: `${dayNameEn} (${dayNum}/${mo})`,
        isToday,
        isPast,
        isFuture,
        isNextWeek,
      });
    }
    return list;
  };

  const currentWeek = buildWeekDays(currentSaturdayUtc, false);

  // Check if next week is unlocked: Thursday at/after 21:00 (9:00 PM Gaza time) or Friday (or explicitly enabled for admin)
  const isThursdayAtOrAfter9Pm = dayOfWeek === 4 && currentTimeStr >= "21:00";
  const isFriday = dayOfWeek === 5;
  const isNextWeekUnlocked = alwaysIncludeNextWeek || isThursdayAtOrAfter9Pm || isFriday;

  let nextWeek: AllowedWeekDate[] = [];
  if (isNextWeekUnlocked) {
    const nextSaturdayUtc = new Date(currentSaturdayUtc.getTime());
    nextSaturdayUtc.setUTCDate(nextSaturdayUtc.getUTCDate() + 7);
    nextWeek = buildWeekDays(nextSaturdayUtc, true);
  }

  const allAllowed = [...currentWeek, ...nextWeek];

  let defaultDate = gazaNow.dateStr;
  if (isFriday || isThursdayAtOrAfter9Pm) {
    defaultDate = nextWeek.length > 0 ? nextWeek[0].date : currentWeek[currentWeek.length - 1].date;
  }

  return {
    currentWeek,
    nextWeek,
    allAllowed,
    defaultDate,
  };
}


