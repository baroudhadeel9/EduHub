import { getMemberAuthSession } from "./applications";
import { API_BASE_URL, extractErrorMessage, getAdminHeaders, safeJsonParse } from "./apiClient";

export interface AchievementImageItem {
  id: string;
  url: string;
  is_cover: boolean;
  caption?: string;
}

export interface AchievementMemberSummary {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  member_type?: string;
  status?: string;
}

export interface MemberAchievementItem {
  id: string;
  title: string;
  title_en?: string | null;
  category: "project" | "freelance_job" | "certificate" | "employment" | "competition" | "other" | string;
  description: string;
  description_en?: string | null;
  date_achieved: string;
  link_url?: string | null;
  image_url?: string | null;
  cover_image_url?: string | null;
  has_image?: boolean;
  images?: AchievementImageItem[];
  images_count?: number;
  skills_used?: string;
  is_highlighted?: boolean;
  featured_order?: number;
  public_display_name?: string | null;
  public_display_name_en?: string | null;
  eduhub_impact_tags?: string | null;
  eduhub_impact_note?: string | null;
  eduhub_impact_note_en?: string | null;
  created_at?: string;
  updated_at?: string | null;
  member?: AchievementMemberSummary | null;
}

export interface FeaturedAchievementItem {
  id: string;
  student_name: string;
  student_name_en?: string | null;
  title: string;
  title_en?: string | null;
  category: string;
  category_label: string;
  category_label_en: string;
  description: string;
  description_en?: string | null;
  eduhub_impact_note: string;
  eduhub_impact_note_en?: string | null;
  date_achieved: string;
  date_badge: string;
  date_badge_en: string;
  featured_order: number;
  cover_image_url?: string | null;
  image_url?: string | null;
  images: AchievementImageItem[];
  images_count: number;
}

export interface AdminAchievementsStats {
  total: number;
  unique_students: number;
  featured_count: number;
  with_images: number;
  total_images: number;
}

export interface UpdateFeaturedAchievementPayload {
  is_highlighted: boolean;
  featured_order?: number | null;
  public_display_name?: string | null;
  public_display_name_en?: string | null;
  title_en?: string | null;
  description_en?: string | null;
  eduhub_impact_note_en?: string | null;
}

export interface CreateAchievementPayload {
  title: string;
  title_en?: string;
  category: string;
  description?: string;
  description_en?: string;
  date_achieved?: string;
  link_url?: string;
  skills_used?: string;
  eduhub_impact_tags?: string;
  eduhub_impact_note?: string;
  eduhub_impact_note_en?: string;
  cover_index?: number;
  image?: File | null;
  images?: File[];
  image_base64?: string;
  image_mime?: string;
}

export interface UpdateAchievementPayload extends CreateAchievementPayload {
  remove_image_ids?: string[];
  cover_image_id?: string;
}

export async function compressImageClientSide(
  file: File,
  maxDimension = 1280,
  quality = 0.8
): Promise<File> {
  if (typeof window === "undefined" || !file.type.startsWith("image/") || file.size < 150 * 1024) {
    return file;
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.max(1, Math.round((height * maxDimension) / width));
            width = maxDimension;
          } else {
            width = Math.max(1, Math.round((width * maxDimension) / height));
            height = maxDimension;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(file);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (!blob || blob.size >= file.size) {
              resolve(file);
              return;
            }
            const compressed = new File([blob], file.name.replace(/\.[^.]+$/, ".webp"), {
              type: blob.type || "image/webp",
              lastModified: Date.now(),
            });
            resolve(compressed);
          },
          "image/webp",
          quality
        );
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

function buildAchievementBody(
  payload: CreateAchievementPayload | UpdateAchievementPayload,
  isUpdate = false
): { body: BodyInit; headers: Record<string, string> } {
  const upd = payload as UpdateAchievementPayload;
  const hasFiles = (payload.images && payload.images.length > 0) || payload.image instanceof File;
  const useMultipart = hasFiles || (isUpdate && Array.isArray(upd.remove_image_ids) && upd.remove_image_ids.length > 0);

  if (useMultipart) {
    const formData = new FormData();
    formData.append("title", payload.title);
    if (payload.title_en !== undefined) formData.append("title_en", payload.title_en);
    formData.append("category", payload.category);
    formData.append("description", payload.description ?? "");
    if (payload.description_en !== undefined) formData.append("description_en", payload.description_en);
    if (payload.date_achieved) formData.append("date_achieved", payload.date_achieved);
    formData.append("link_url", payload.link_url ?? "");
    formData.append("skills_used", payload.skills_used ?? "");
    formData.append("eduhub_impact_tags", payload.eduhub_impact_tags ?? "");
    formData.append("eduhub_impact_note", payload.eduhub_impact_note ?? "");
    if (payload.eduhub_impact_note_en !== undefined) {
      formData.append("eduhub_impact_note_en", payload.eduhub_impact_note_en);
    }

    if (typeof payload.cover_index === "number") {
      formData.append("cover_index", String(payload.cover_index));
    }
    if (isUpdate && upd.cover_image_id) {
      formData.append("cover_image_id", upd.cover_image_id);
    }
    if (isUpdate && Array.isArray(upd.remove_image_ids) && upd.remove_image_ids.length > 0) {
      formData.append("remove_image_ids", JSON.stringify(upd.remove_image_ids));
    }

    if (payload.images && payload.images.length > 0) {
      payload.images.forEach((img) => {
        formData.append("images[]", img);
      });
    } else if (payload.image instanceof File) {
      formData.append("image", payload.image);
    }

    return { body: formData, headers: {} };
  }

  return {
    body: JSON.stringify(payload),
    headers: { "Content-Type": "application/json" },
  };
}

function normalizeAchievementProxyUrl(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/api/proxy/")) return trimmed;
  if (trimmed.startsWith("/api/achievements/")) {
    return `/api/proxy/${trimmed.slice("/api/".length)}`;
  }
  const match = trimmed.match(/^https?:\/\/[^/]+\/api\/(achievements\/.+)$/i);
  if (match?.[1]) {
    return `/api/proxy/${match[1]}`;
  }
  return trimmed;
}

function normalizeAchievementItem(item: MemberAchievementItem): MemberAchievementItem {
  return {
    ...item,
    image_url: normalizeAchievementProxyUrl(item.image_url),
    cover_image_url: normalizeAchievementProxyUrl(item.cover_image_url),
    images: Array.isArray(item.images)
      ? item.images.map((img) => ({
          ...img,
          url: normalizeAchievementProxyUrl(img.url) || img.url,
        }))
      : item.images,
  };
}

async function compressPayloadImages<T extends CreateAchievementPayload>(payload: T): Promise<T> {
  const next = { ...payload };
  if (next.images && next.images.length > 0) {
    next.images = await Promise.all(next.images.map((img) => compressImageClientSide(img)));
  } else if (next.image instanceof File) {
    next.image = await compressImageClientSide(next.image);
  }
  return next;
}

/**
 * Fetch authenticated member's personal achievements
 */
export async function getMemberAchievementsApi(): Promise<MemberAchievementItem[]> {
  try {
    const session = getMemberAuthSession();
    if (!session) return [];

    const headers: Record<string, string> = {
      Accept: "application/json",
      "X-Auth-Scope": "member",
    };
    if (session.token) {
      headers.Authorization = `Bearer ${session.token}`;
    }

    const res = await fetch(`${API_BASE_URL}/member/achievements`, {
      method: "GET",
      headers,
      credentials: "same-origin",
      cache: "no-store",
    });

    if (!res.ok) return [];
    const json = await safeJsonParse<{ data?: MemberAchievementItem[] }>(res);
    const list = Array.isArray(json?.data) ? json.data : [];
    return list.map(normalizeAchievementItem);
  } catch (err) {
    console.error("Failed to fetch member achievements:", err);
    return [];
  }
}

/**
 * Add a new achievement for the authenticated member (with multiple project images)
 */
export async function createMemberAchievementApi(
  payload: CreateAchievementPayload
): Promise<{ success: boolean; data?: MemberAchievementItem; message?: string }> {
  try {
    const session = getMemberAuthSession();
    if (!session) {
      return { success: false, message: "يرجى تسجيل الدخول أولاً لإضافة إنجاز." };
    }

    const compressed = await compressPayloadImages(payload);
    const { body, headers } = buildAchievementBody(compressed, false);
    const reqHeaders: Record<string, string> = {
      Accept: "application/json",
      "X-Auth-Scope": "member",
      ...headers,
    };
    if (session.token) {
      reqHeaders.Authorization = `Bearer ${session.token}`;
    }

    const res = await fetch(`${API_BASE_URL}/member/achievements`, {
      method: "POST",
      headers: reqHeaders,
      credentials: "same-origin",
      body,
    });

    const json = await safeJsonParse<{ data?: MemberAchievementItem; message?: string }>(res);
    if (!res.ok || !json) {
      return {
        success: false,
        message: extractErrorMessage(json, res, "تعذر حفظ الإنجاز، يرجى مراجعة البيانات."),
      };
    }

    return {
      success: true,
      data: json.data ? normalizeAchievementItem(json.data) : undefined,
      message: json.message || "تم حفظ الإنجاز بنجاح!",
    };
  } catch (err) {
    console.error("Failed to create achievement:", err);
    return {
      success: false,
      message: "حدث خطأ أثناء الاتصال بالخادم.",
    };
  }
}

/**
 * Update an existing achievement for the authenticated member (text, cover, add/remove images)
 */
export async function updateMemberAchievementApi(
  id: string,
  payload: UpdateAchievementPayload
): Promise<{ success: boolean; data?: MemberAchievementItem; message?: string }> {
  try {
    const session = getMemberAuthSession();
    if (!session) {
      return { success: false, message: "يرجى تسجيل الدخول أولاً لتعديل الإنجاز." };
    }

    const compressed = await compressPayloadImages(payload);
    const { body, headers } = buildAchievementBody(compressed, true);
    const reqHeaders: Record<string, string> = {
      Accept: "application/json",
      "X-Auth-Scope": "member",
      ...headers,
    };
    if (session.token) {
      reqHeaders.Authorization = `Bearer ${session.token}`;
    }

    const res = await fetch(`${API_BASE_URL}/member/achievements/${id}`, {
      method: "POST",
      headers: reqHeaders,
      credentials: "same-origin",
      body,
    });

    const json = await safeJsonParse<{ data?: MemberAchievementItem; message?: string }>(res);
    if (!res.ok || !json) {
      return {
        success: false,
        message: extractErrorMessage(json, res, "تعذر تعديل الإنجاز، يرجى مراجعة البيانات."),
      };
    }

    return {
      success: true,
      data: json.data ? normalizeAchievementItem(json.data) : undefined,
      message: json.message || "تم تحديث الإنجاز بنجاح!",
    };
  } catch (err) {
    console.error("Failed to update achievement:", err);
    return {
      success: false,
      message: "حدث خطأ أثناء الاتصال بالخادم.",
    };
  }
}

/**
 * Delete member's achievement
 */
export async function deleteMemberAchievementApi(id: string): Promise<{ success: boolean; message?: string }> {
  try {
    const session = getMemberAuthSession();
    if (!session) {
      return { success: false, message: "غير مصرح." };
    }

    const headers: Record<string, string> = {
      Accept: "application/json",
      "X-Auth-Scope": "member",
    };
    if (session.token) {
      headers.Authorization = `Bearer ${session.token}`;
    }

    const res = await fetch(`${API_BASE_URL}/member/achievements/${id}`, {
      method: "DELETE",
      headers,
      credentials: "same-origin",
    });

    const json = await safeJsonParse<{ message?: string }>(res);
    if (!res.ok) {
      return { success: false, message: extractErrorMessage(json, res, "تعذر حذف الإنجاز.") };
    }

    return { success: true, message: json?.message || "تم حذف الإنجاز." };
  } catch (err) {
    console.error("Failed to delete achievement:", err);
    return { success: false, message: "حدث خطأ في الاتصال بالخادم." };
  }
}

/**
 * Admin: Fetch ALL students' achievements with stats & filters
 */
export async function getAdminAllAchievementsApi(params?: {
  search?: string;
  category?: string;
  hasImages?: boolean;
  featured?: boolean;
  memberId?: string | number;
}): Promise<{
  success: boolean;
  data: MemberAchievementItem[];
  stats: AdminAchievementsStats;
  message?: string;
}> {
  const emptyStats: AdminAchievementsStats = {
    total: 0,
    unique_students: 0,
    featured_count: 0,
    with_images: 0,
    total_images: 0,
  };
  try {
    const query = new URLSearchParams();
    if (params?.search?.trim()) query.set("search", params.search.trim());
    if (params?.category && params.category !== "all") query.set("category", params.category);
    if (params?.hasImages) query.set("has_images", "1");
    if (params?.featured) query.set("featured", "1");
    if (params?.memberId) query.set("member_id", String(params.memberId));

    const qs = query.toString() ? `?${query.toString()}` : "";
    const res = await fetch(`${API_BASE_URL}/admin/achievements${qs}`, {
      method: "GET",
      headers: getAdminHeaders(),
      credentials: "same-origin",
      cache: "no-store",
    });

    const json = await safeJsonParse<{
      success?: boolean;
      data?: MemberAchievementItem[];
      stats?: AdminAchievementsStats;
      message?: string;
    }>(res);

    if (!res.ok || !json) {
      return {
        success: false,
        data: [],
        stats: emptyStats,
        message: extractErrorMessage(json, res, "تعذر تحميل إنجازات الطلاب."),
      };
    }

    const list = Array.isArray(json.data) ? json.data : [];
    return {
      success: true,
      data: list.map(normalizeAchievementItem),
      stats: json.stats || emptyStats,
    };
  } catch (err) {
    console.error("Failed to fetch all student achievements:", err);
    return {
      success: false,
      data: [],
      stats: emptyStats,
      message: "حدث خطأ أثناء الاتصال بالخادم.",
    };
  }
}

/**
 * Admin: Fetch achievements of a specific member
 */
export async function getAdminMemberAchievementsApi(memberId: string | number): Promise<MemberAchievementItem[]> {
  try {
    const headers = getAdminHeaders();
    const res = await fetch(`${API_BASE_URL}/admin/members/${memberId}/achievements`, {
      method: "GET",
      headers,
      credentials: "same-origin",
      cache: "no-store",
    });

    if (!res.ok) return [];
    const json = await safeJsonParse<{ data?: MemberAchievementItem[] }>(res);
    const list = Array.isArray(json?.data) ? json.data : [];
    return list.map(normalizeAchievementItem);
  } catch (err) {
    console.error("Failed to fetch member achievements for admin:", err);
    return [];
  }
}

/**
 * Admin: Add an achievement for a specific member (with multiple images & cover selection)
 */
export async function createAdminMemberAchievementApi(
  memberId: string | number,
  payload: CreateAchievementPayload
): Promise<{ success: boolean; data?: MemberAchievementItem; message?: string }> {
  try {
    const compressed = await compressPayloadImages(payload);
    const { body, headers } = buildAchievementBody(compressed, false);
    const adminHeaders = getAdminHeaders(headers);

    const res = await fetch(`${API_BASE_URL}/admin/members/${memberId}/achievements`, {
      method: "POST",
      headers: adminHeaders,
      credentials: "same-origin",
      body,
    });

    const json = await safeJsonParse<{ data?: MemberAchievementItem; message?: string }>(res);
    if (!res.ok || !json) {
      return { success: false, message: extractErrorMessage(json, res, "تعذر حفظ الإنجاز.") };
    }

    return {
      success: true,
      data: json.data ? normalizeAchievementItem(json.data) : undefined,
      message: json.message || "تم حفظ الإنجاز للعضو بنجاح!",
    };
  } catch (err) {
    console.error("Failed to add achievement by admin:", err);
    return { success: false, message: "حدث خطأ في الاتصال بالسيرفر." };
  }
}

/**
 * Admin: Update an achievement (text, cover, add/remove images)
 */
export async function updateAdminAchievementApi(
  id: string,
  payload: UpdateAchievementPayload
): Promise<{ success: boolean; data?: MemberAchievementItem; message?: string }> {
  try {
    const compressed = await compressPayloadImages(payload);
    const { body, headers } = buildAchievementBody(compressed, true);
    const adminHeaders = getAdminHeaders(headers);

    const res = await fetch(`${API_BASE_URL}/admin/achievements/${id}`, {
      method: "POST",
      headers: adminHeaders,
      credentials: "same-origin",
      body,
    });

    const json = await safeJsonParse<{ data?: MemberAchievementItem; message?: string }>(res);
    if (!res.ok || !json) {
      return { success: false, message: extractErrorMessage(json, res, "تعذر تعديل الإنجاز.") };
    }

    return {
      success: true,
      data: json.data ? normalizeAchievementItem(json.data) : undefined,
      message: json.message || "تم تحديث الإنجاز بنجاح!",
    };
  } catch (err) {
    console.error("Failed to update achievement by admin:", err);
    return { success: false, message: "حدث خطأ في الاتصال بالسيرفر." };
  }
}

/**
 * Public: Fetch admin-highlighted achievements for the landing page
 */
export async function getPublicFeaturedAchievementsApi(): Promise<{
  success: boolean;
  data: FeaturedAchievementItem[];
}> {
  try {
    const res = await fetch(`${API_BASE_URL}/achievements/featured`, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!res.ok) {
      return { success: false, data: [] };
    }

    const json = await safeJsonParse<{ success?: boolean; data?: FeaturedAchievementItem[] }>(res);
    const list = Array.isArray(json?.data) ? json.data : [];
    return { success: true, data: list };
  } catch {
    return { success: false, data: [] };
  }
}

/**
 * Admin: Publish / unpublish an achievement on the homepage with bilingual fields & order
 */
export async function updateAdminFeaturedAchievementApi(
  id: string,
  payload: UpdateFeaturedAchievementPayload
): Promise<{ success: boolean; data?: MemberAchievementItem; message?: string }> {
  try {
    const res = await fetch(`${API_BASE_URL}/admin/achievements/${id}/featured`, {
      method: "PATCH",
      headers: getAdminHeaders({ "Content-Type": "application/json" }),
      credentials: "same-origin",
      body: JSON.stringify(payload),
    });

    const json = await safeJsonParse<{ data?: MemberAchievementItem; message?: string }>(res);
    if (!res.ok || !json) {
      return {
        success: false,
        message: extractErrorMessage(json, res, "تعذر تحديث إعدادات النشر بالصفحة الرئيسية."),
      };
    }

    return {
      success: true,
      data: json.data ? normalizeAchievementItem(json.data) : undefined,
      message: json.message || "تم تحديث إعدادات الصفحة الرئيسية بنجاح!",
    };
  } catch (err) {
    console.error("Failed to update featured achievement:", err);
    return { success: false, message: "حدث خطأ أثناء الاتصال بالسيرفر." };
  }
}

/**
 * Admin: Persist homepage display order (1, 2, 3...) for featured achievements
 */
export async function reorderAdminFeaturedAchievementsApi(
  orderedIds: string[]
): Promise<{ success: boolean; data?: MemberAchievementItem[]; message?: string }> {
  try {
    const res = await fetch(`${API_BASE_URL}/admin/achievements/reorder`, {
      method: "POST",
      headers: getAdminHeaders({ "Content-Type": "application/json" }),
      credentials: "same-origin",
      body: JSON.stringify({ ordered_ids: orderedIds.map((id) => Number(id)) }),
    });

    const json = await safeJsonParse<{ data?: MemberAchievementItem[]; message?: string }>(res);
    if (!res.ok || !json) {
      return {
        success: false,
        message: extractErrorMessage(json, res, "تعذر حفظ الترتيب."),
      };
    }

    const list = Array.isArray(json.data) ? json.data.map(normalizeAchievementItem) : [];
    return {
      success: true,
      data: list,
      message: json.message || "تم حفظ الترتيب بنجاح!",
    };
  } catch (err) {
    console.error("Failed to reorder featured achievements:", err);
    return { success: false, message: "حدث خطأ أثناء الاتصال بالسيرفر." };
  }
}

/**
 * Admin: Delete an achievement
 */
export async function deleteAdminMemberAchievementApi(id: string): Promise<{ success: boolean; message?: string }> {
  try {
    const headers = getAdminHeaders();
    const res = await fetch(`${API_BASE_URL}/admin/achievements/${id}`, {
      method: "DELETE",
      headers,
      credentials: "same-origin",
    });

    const json = await safeJsonParse<{ message?: string }>(res);
    if (!res.ok) {
      return { success: false, message: extractErrorMessage(json, res, "تعذر حذف الإنجاز.") };
    }
    return { success: true, message: json?.message || "تم حذف الإنجاز." };
  } catch (err) {
    console.error("Failed to delete achievement by admin:", err);
    return { success: false, message: "فشل الحذف." };
  }
}
