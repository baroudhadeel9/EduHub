import { getMemberAuthSession, getAdminHeaders } from "./applications";

const API_BASE_URL =
  typeof window !== "undefined"
    ? "/api/proxy"
    : process.env.BACKEND_API_URL ||
      process.env.NEXT_PUBLIC_API_BASE_URL ||
      (process.env.NODE_ENV === "development" ||
      process.env.DISABLE_CLOUD_FALLBACK === "true"
        ? "http://127.0.0.1:8000/api"
        : "https://eduhub-api-uz1z.onrender.com/api");

export interface AchievementImageItem {
  id: string;
  url: string;
  is_cover: boolean;
  caption?: string;
}

export interface MemberAchievementItem {
  id: string;
  title: string;
  category: "project" | "freelance_job" | "certificate" | "employment" | "competition" | "other" | string;
  description: string;
  date_achieved: string;
  link_url?: string | null;
  image_url?: string | null;
  cover_image_url?: string | null;
  has_image?: boolean;
  images?: AchievementImageItem[];
  images_count?: number;
  skills_used?: string;
  eduhub_impact_tags?: string | null;
  eduhub_impact_note?: string | null;
  created_at?: string;
}

export interface CreateAchievementPayload {
  title: string;
  category: string;
  description?: string;
  date_achieved?: string;
  link_url?: string;
  skills_used?: string;
  eduhub_impact_tags?: string;
  eduhub_impact_note?: string;
  cover_index?: number;
  image?: File | null;
  images?: File[];
  image_base64?: string;
  image_mime?: string;
}

export async function compressImageClientSide(
  file: File,
  maxDimension = 1400,
  quality = 0.82
): Promise<File> {
  if (typeof window === "undefined" || !file.type.startsWith("image/") || file.size < 250 * 1024) {
    return file;
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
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
            if (!blob) {
              resolve(file);
              return;
            }
            const compressed = new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), {
              type: "image/jpeg",
              lastModified: Date.now(),
            });
            resolve(compressed);
          },
          "image/jpeg",
          quality
        );
      };
      img.onerror = () => resolve(file);
      img.src = e.target?.result as string;
    };
    reader.onerror = () => resolve(file);
    reader.readAsDataURL(file);
  });
}

function buildAchievementBody(payload: CreateAchievementPayload): { body: BodyInit; headers: Record<string, string> } {
  const hasFiles = (payload.images && payload.images.length > 0) || payload.image instanceof File;

  if (hasFiles) {
    const formData = new FormData();
    formData.append("title", payload.title);
    formData.append("category", payload.category);
    if (payload.description) formData.append("description", payload.description);
    if (payload.date_achieved) formData.append("date_achieved", payload.date_achieved);
    if (payload.link_url) formData.append("link_url", payload.link_url);
    if (payload.skills_used) formData.append("skills_used", payload.skills_used);
    if (payload.eduhub_impact_tags) formData.append("eduhub_impact_tags", payload.eduhub_impact_tags);
    if (payload.eduhub_impact_note) formData.append("eduhub_impact_note", payload.eduhub_impact_note);
    formData.append("cover_index", String(payload.cover_index ?? 0));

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

/**
 * Fetch authenticated member's personal achievements
 */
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
    const json = await res.json();
    const list = Array.isArray(json?.data) ? (json.data as MemberAchievementItem[]) : [];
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

    if (payload.images && payload.images.length > 0) {
      payload.images = await Promise.all(
        payload.images.map((img) => compressImageClientSide(img))
      );
    } else if (payload.image instanceof File) {
      try {
        payload.image = await compressImageClientSide(payload.image);
      } catch {
        // fallback to raw file
      }
    }

    const { body, headers } = buildAchievementBody(payload);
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

    const json = await res.json();
    if (!res.ok) {
      return {
        success: false,
        message: json?.message || "تعذر حفظ الإنجاز، يرجى مراجعة البيانات.",
      };
    }

    return {
      success: true,
      data: json?.data ? normalizeAchievementItem(json.data as MemberAchievementItem) : undefined,
      message: json?.message || "تم حفظ الإنجاز بنجاح!",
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

    const json = await res.json();
    if (!res.ok) {
      return { success: false, message: json?.message || "تعذر حذف الإنجاز." };
    }

    return { success: true, message: json?.message || "تم حذف الإنجاز." };
  } catch (err) {
    console.error("Failed to delete achievement:", err);
    return { success: false, message: "حدث خطأ في الاتصال بالخادم." };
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
    const json = await res.json();
    const list = Array.isArray(json?.data) ? (json.data as MemberAchievementItem[]) : [];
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
    if (payload.images && payload.images.length > 0) {
      payload.images = await Promise.all(
        payload.images.map((img) => compressImageClientSide(img))
      );
    } else if (payload.image instanceof File) {
      try {
        payload.image = await compressImageClientSide(payload.image);
      } catch {
        // fallback to raw file
      }
    }

    const { body, headers } = buildAchievementBody(payload);
    const adminHeaders = getAdminHeaders(headers);

    const res = await fetch(`${API_BASE_URL}/admin/members/${memberId}/achievements`, {
      method: "POST",
      headers: adminHeaders,
      credentials: "same-origin",
      body,
    });

    const json = await res.json();
    if (!res.ok) {
      return { success: false, message: json?.message || "تعذر حفظ الإنجاز." };
    }

    return {
      success: true,
      data: json?.data ? normalizeAchievementItem(json.data as MemberAchievementItem) : undefined,
      message: json?.message || "تم حفظ الإنجاز للعضو بنجاح!",
    };
  } catch (err) {
    console.error("Failed to add achievement by admin:", err);
    return { success: false, message: "حدث خطأ في الاتصال بالسيرفر." };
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
    });

    const json = await res.json().catch(() => null);
    if (!res.ok) {
      return { success: false, message: json?.message || "تعذر حذف الإنجاز." };
    }
    return { success: true, message: json?.message || "تم حذف الإنجاز." };
  } catch (err) {
    console.error("Failed to delete achievement by admin:", err);
    return { success: false, message: "فشل الحذف." };
  }
}
