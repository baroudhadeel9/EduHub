import { EventAttendee, EventItem } from "@/services/events";
import { getGazaTodayDateString } from "@/utils/dateTime";

function cleanCsvCell(str: string): string {
  return `"${(str || "").replace(/"/g, '""').replace(/[\r\n]+/g, " ").trim()}"`;
}

/**
 * Generate and download an Excel-compatible UTF-8 BOM CSV roster for a single event.
 */
export function exportEventAttendeesCsv(
  selectedEvent: EventItem,
  attendees: Array<EventAttendee & { event_title?: string }>
): void {
  const headers = [
    "الرقم",
    "الاسم",
    "الورشة",
    "الهاتف (واتساب)",
    "العمر",
    "الجنس",
    "التخصص",
    "الجامعة",
    "البريد الإلكتروني",
    "سبب الاهتمام بالورشة",
    "إجابات الأسئلة الإضافية",
    "حالة الطلب",
    "حالة الحضور الفعلي",
    "تاريخ التسجيل",
  ];

  const rows = attendees.map((a, idx) => {
    let customAnswersStr = "";
    if (a.custom_answers && typeof a.custom_answers === "object") {
      customAnswersStr = Object.entries(a.custom_answers)
        .map(([qid, ans]) => `${qid}: ${ans}`)
        .join(" | ");
    }

    const genderLabel =
      a.gender === "male" ? "ذكر" : a.gender === "female" ? "أنثى" : a.gender || "";
    const attendanceLabel =
      a.attendance_status === "attended"
        ? "حضر الورشة فعلياً"
        : a.attendance_status === "absent"
          ? "غائب"
          : "بانتظار الحضور";

    return [
      idx + 1,
      cleanCsvCell(a.name || ""),
      cleanCsvCell(a.event_title || selectedEvent.title || ""),
      cleanCsvCell(a.phone || ""),
      a.age || "",
      cleanCsvCell(genderLabel),
      cleanCsvCell(a.specialty || ""),
      cleanCsvCell(a.university || ""),
      cleanCsvCell(a.email || ""),
      cleanCsvCell(a.motivation || ""),
      cleanCsvCell(customAnswersStr),
      a.status === "accepted" ? "مقبول" : a.status === "rejected" ? "مرفوض" : "قيد المراجعة",
      cleanCsvCell(attendanceLabel),
      cleanCsvCell(a.registered_at || a.created_at || ""),
    ];
  });

  const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  const cleanTitle = (selectedEvent.title || "workshop")
    .replace(/[/\\?%*:|"<>]/g, "_")
    .replace(/\s+/g, "_");
  const fileName = `attendance_${cleanTitle}_${getGazaTodayDateString()}.csv`;
  link.setAttribute("download", fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
