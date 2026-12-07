export const MEMBER_STORAGE_KEY = "eduhub_member_session";
export const MEMBER_SESSION_CHANGE_EVENT = "eduhub_member_session_changed";

export type RegistrationGender = "ذكر" | "أنثى";

export interface ParsedMemberSession {
  memberKey: string;
  token: string | null;
  name: string;
  phone: string;
  email: string;
  gender: RegistrationGender;
  specialty: string;
  university: string;
}

export interface EventRegistrationFormState {
  ownerKey: string | null;
  eventId: number | null;
  name: string;
  phone: string;
  email: string;
  age: string;
  gender: RegistrationGender;
  specialty: string;
  university: string;
  motivation: string;
  customAnswers: Record<string, string>;
  isMember: boolean;
  errorMsg: string;
  isSuccess: boolean;
  loading: boolean;
  activeRequestId: number | null;
}

export interface SubmissionRequestOwnership {
  requestId: number;
  ownerKey: string | null;
  eventId: number | null;
}

export interface LiveModalContext {
  isMounted: boolean;
  isOpen: boolean;
  eventId: number | null;
  ownerKey: string | null;
  activeRequestId: number | null;
}

export type EditableRegistrationField =
  | "name"
  | "phone"
  | "email"
  | "age"
  | "specialty"
  | "university"
  | "motivation";

export type EventRegistrationFormAction =
  | {
      type: "OPEN_OR_EVENT_CHANGE";
      session: ParsedMemberSession | null;
      eventId: number | null;
    }
  | {
      type: "SYNC_SESSION";
      session: ParsedMemberSession | null;
      eventId: number | null;
      errorNotice?: string;
    }
  | {
      type: "UPDATE_FIELD";
      field: EditableRegistrationField;
      value: string;
      session: ParsedMemberSession | null;
      eventId: number | null;
    }
  | {
      type: "SET_GENDER";
      value: RegistrationGender;
      session: ParsedMemberSession | null;
      eventId: number | null;
    }
  | {
      type: "SET_IS_MEMBER";
      value: boolean;
      session: ParsedMemberSession | null;
      eventId: number | null;
    }
  | {
      type: "SET_CUSTOM_ANSWER";
      questionId: string;
      value: string;
      session: ParsedMemberSession | null;
      eventId: number | null;
    }
  | { type: "SET_LOADING"; loading: boolean }
  | { type: "SET_ERROR"; errorMsg: string }
  | {
      type: "SUBMIT_START";
      request: SubmissionRequestOwnership;
      session: ParsedMemberSession | null;
    }
  | {
      type: "SUBMIT_RESOLVE_SUCCESS";
      request: SubmissionRequestOwnership;
      currentSession: ParsedMemberSession | null;
      currentEventId: number | null;
    }
  | {
      type: "SUBMIT_RESOLVE_ERROR";
      request: SubmissionRequestOwnership;
      currentSession: ParsedMemberSession | null;
      currentEventId: number | null;
      errorMsg: string;
    }
  | {
      type: "SUBMIT_FINISH";
      request: SubmissionRequestOwnership;
      currentSession: ParsedMemberSession | null;
      currentEventId: number | null;
    }
  | {
      type: "SUBMIT_SUCCESS";
      session: ParsedMemberSession | null;
      eventId: number | null;
    }
  | {
      type: "EXPLICIT_RESET";
      session: ParsedMemberSession | null;
      eventId: number | null;
    }
  | { type: "RESET_TRANSIENT" };

export interface StorageReader {
  getItem: (key: string) => string | null;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function safeTrimmedString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function hasInvalidNonStringValue(value: unknown): boolean {
  return value !== undefined && value !== null && typeof value !== "string";
}

function normalizeRegistrationGender(value: unknown): RegistrationGender {
  if (typeof value !== "string") return "ذكر";
  const normalized = value.trim().toLowerCase();
  if (normalized === "female" || value.trim() === "أنثى") {
    return "أنثى";
  }
  return "ذكر";
}

/**
 * Safely parse raw JSON stored under `eduhub_member_session`.
 * Rejects malformed JSON, non-object payloads, empty/non-string tokens,
 * invalid field types, and payloads without a valid member identity.
 */
export function parseMemberSessionRaw(
  raw: string | null | undefined
): ParsedMemberSession | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return null;
  }

  if (!isPlainObject(parsed)) return null;

  let token: string | null = null;
  if ("token" in parsed && parsed.token !== undefined) {
    if (typeof parsed.token !== "string" || !parsed.token.trim()) {
      return null;
    }
    token = parsed.token.trim();
  }

  let memberObj: Record<string, unknown>;
  if ("member" in parsed && parsed.member !== undefined) {
    if (!isPlainObject(parsed.member)) {
      return null;
    }
    memberObj = parsed.member;
  } else {
    memberObj = parsed;
  }

  if (
    hasInvalidNonStringValue(memberObj.name) ||
    hasInvalidNonStringValue(memberObj.email) ||
    hasInvalidNonStringValue(memberObj.phone) ||
    hasInvalidNonStringValue(memberObj.specialty) ||
    hasInvalidNonStringValue(memberObj.university)
  ) {
    return null;
  }

  let normalizedId = "";
  if ("id" in memberObj && memberObj.id !== undefined && memberObj.id !== null) {
    if (typeof memberObj.id === "string") {
      normalizedId = memberObj.id.trim();
    } else if (typeof memberObj.id === "number" && Number.isFinite(memberObj.id)) {
      normalizedId = String(memberObj.id);
    } else {
      return null;
    }
  }

  const name = safeTrimmedString(memberObj.name);
  const email = safeTrimmedString(memberObj.email);
  const phone = safeTrimmedString(memberObj.phone);
  const specialty = safeTrimmedString(memberObj.specialty);
  const university = safeTrimmedString(memberObj.university);
  const gender = normalizeRegistrationGender(memberObj.gender);

  if (!name && !email) {
    return null;
  }

  const keyParts: string[] = [];
  if (normalizedId) keyParts.push(`id:${normalizedId}`);
  if (email) keyParts.push(`email:${email.toLowerCase()}`);
  if (name) keyParts.push(`name:${name.toLowerCase()}`);

  return {
    memberKey: keyParts.join("|"),
    token,
    name,
    phone,
    email,
    gender,
    specialty,
    university,
  };
}

export function readMemberSession(
  storage?: StorageReader | null
): ParsedMemberSession | null {
  const targetStorage =
    storage !== undefined
      ? storage
      : typeof window !== "undefined"
        ? window.localStorage
        : null;

  if (!targetStorage) return null;

  try {
    return parseMemberSessionRaw(targetStorage.getItem(MEMBER_STORAGE_KEY));
  } catch {
    return null;
  }
}

let cachedRawSession: string | null | undefined = undefined;
let cachedParsedSession: ParsedMemberSession | null = null;

/**
 * Referentially stable snapshot reader for React `useSyncExternalStore`.
 */
export function getMemberRegistrationSessionSnapshot(): ParsedMemberSession | null {
  if (typeof window === "undefined") return null;

  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(MEMBER_STORAGE_KEY);
  } catch {
    raw = null;
  }

  if (raw === cachedRawSession) {
    return cachedParsedSession;
  }

  cachedRawSession = raw;
  cachedParsedSession = parseMemberSessionRaw(raw);
  return cachedParsedSession;
}

export function getServerMemberRegistrationSessionSnapshot(): ParsedMemberSession | null {
  return null;
}

export function subscribeToMemberRegistrationSession(
  onStoreChange: () => void
): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === MEMBER_STORAGE_KEY) {
      onStoreChange();
    }
  };

  const handleMemberSessionEvent = () => {
    onStoreChange();
  };

  const handleFocus = () => {
    onStoreChange();
  };

  const handleVisibilityChange = () => {
    if (typeof document === "undefined" || document.visibilityState === "visible") {
      onStoreChange();
    }
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(MEMBER_SESSION_CHANGE_EVENT, handleMemberSessionEvent);
  window.addEventListener("focus", handleFocus);
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", handleVisibilityChange);
  }

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(MEMBER_SESSION_CHANGE_EVENT, handleMemberSessionEvent);
    window.removeEventListener("focus", handleFocus);
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    }
  };
}

export function createInitialModalState(
  eventId: number | null = null
): EventRegistrationFormState {
  return {
    ownerKey: null,
    eventId,
    name: "",
    phone: "",
    email: "",
    age: "",
    gender: "ذكر",
    specialty: "",
    university: "",
    motivation: "",
    customAnswers: {},
    isMember: false,
    errorMsg: "",
    isSuccess: false,
    loading: false,
    activeRequestId: null,
  };
}

export function createMemberSeededState(
  session: ParsedMemberSession,
  eventId: number | null = null
): EventRegistrationFormState {
  return {
    ownerKey: session.memberKey,
    eventId,
    name: session.name,
    phone: session.phone,
    email: session.email,
    age: "",
    gender: session.gender,
    specialty: session.specialty,
    university: session.university,
    motivation: "",
    customAnswers: {},
    isMember: true,
    errorMsg: "",
    isSuccess: false,
    loading: false,
    activeRequestId: null,
  };
}

export function isSubmissionOwnershipValid(
  request: SubmissionRequestOwnership,
  live: LiveModalContext
): boolean {
  if (!live.isMounted || !live.isOpen) return false;
  if (live.activeRequestId === null || live.activeRequestId !== request.requestId) {
    return false;
  }
  if (live.eventId === null || live.eventId !== request.eventId) {
    return false;
  }
  if (live.ownerKey !== request.ownerKey) {
    return false;
  }
  return true;
}

function isReducerRequestCurrent(
  state: EventRegistrationFormState,
  request: SubmissionRequestOwnership,
  currentSession: ParsedMemberSession | null,
  currentEventId: number | null
): boolean {
  const liveOwnerKey = currentSession?.memberKey ?? null;
  return (
    state.activeRequestId !== null &&
    state.activeRequestId === request.requestId &&
    state.ownerKey === request.ownerKey &&
    liveOwnerKey === request.ownerKey &&
    state.eventId !== null &&
    state.eventId === request.eventId &&
    currentEventId === request.eventId
  );
}

/**
 * Reconcile modal state against the latest session snapshot and target workshop.
 * - Switching members or losing session strictly purges previous member fields.
 * - Keeping the same active member preserves edits while resetting workshop-only state on workshop change.
 * - Keeping visitor state (no authenticated member) preserves manually entered fields.
 */
export function reconcileModalFormState(
  state: EventRegistrationFormState,
  session: ParsedMemberSession | null,
  eventId: number | null,
  mode: "sync" | "open_or_event"
): EventRegistrationFormState {
  const nextOwnerKey = session?.memberKey ?? null;

  if (state.ownerKey !== nextOwnerKey) {
    return session
      ? createMemberSeededState(session, eventId)
      : createInitialModalState(eventId);
  }

  const eventChanged = state.eventId !== eventId;

  if (mode === "sync" && !eventChanged) {
    return state;
  }

  if (mode === "open_or_event" || eventChanged) {
    const shouldClearCustomAnswers = eventChanged || state.isSuccess;
    if (
      !eventChanged &&
      !state.isSuccess &&
      !state.errorMsg &&
      !state.loading &&
      state.activeRequestId === null &&
      !shouldClearCustomAnswers
    ) {
      return state;
    }

    return {
      ...state,
      eventId,
      customAnswers: shouldClearCustomAnswers ? {} : state.customAnswers,
      errorMsg: "",
      isSuccess: false,
      loading: false,
      activeRequestId: null,
    };
  }

  return state;
}

/**
 * Compute immediate render-safe form state so stale member data cannot flash
 * for even a single render frame before effects settle.
 */
export function selectEffectiveModalFormState(
  state: EventRegistrationFormState,
  session: ParsedMemberSession | null,
  eventId: number | null
): EventRegistrationFormState {
  const nextOwnerKey = session?.memberKey ?? null;
  if (state.ownerKey !== nextOwnerKey) {
    return reconcileModalFormState(state, session, eventId, "sync");
  }
  if (state.eventId !== eventId) {
    return reconcileModalFormState(state, session, eventId, "open_or_event");
  }
  return state;
}

export function modalFormReducer(
  state: EventRegistrationFormState,
  action: EventRegistrationFormAction
): EventRegistrationFormState {
  switch (action.type) {
    case "OPEN_OR_EVENT_CHANGE":
      return reconcileModalFormState(
        state,
        action.session,
        action.eventId,
        "open_or_event"
      );

    case "SYNC_SESSION": {
      const next = reconcileModalFormState(
        state,
        action.session,
        action.eventId,
        "sync"
      );
      if (action.errorNotice) {
        return { ...next, errorMsg: action.errorNotice };
      }
      return next;
    }

    case "UPDATE_FIELD": {
      const base = selectEffectiveModalFormState(
        state,
        action.session,
        action.eventId
      );
      return {
        ...base,
        [action.field]: action.value,
      };
    }

    case "SET_GENDER": {
      const base = selectEffectiveModalFormState(
        state,
        action.session,
        action.eventId
      );
      return {
        ...base,
        gender: action.value,
      };
    }

    case "SET_IS_MEMBER": {
      const base = selectEffectiveModalFormState(
        state,
        action.session,
        action.eventId
      );
      return {
        ...base,
        isMember: action.value,
      };
    }

    case "SET_CUSTOM_ANSWER": {
      const base = selectEffectiveModalFormState(
        state,
        action.session,
        action.eventId
      );
      return {
        ...base,
        customAnswers: {
          ...base.customAnswers,
          [action.questionId]: action.value,
        },
      };
    }

    case "SET_LOADING":
      return state.loading === action.loading
        ? state
        : { ...state, loading: action.loading };

    case "SET_ERROR":
      return state.errorMsg === action.errorMsg
        ? state
        : { ...state, errorMsg: action.errorMsg };

    case "SUBMIT_START": {
      const base = selectEffectiveModalFormState(
        state,
        action.session,
        action.request.eventId
      );
      return {
        ...base,
        eventId: action.request.eventId,
        loading: true,
        errorMsg: "",
        isSuccess: false,
        activeRequestId: action.request.requestId,
      };
    }

    case "SUBMIT_RESOLVE_SUCCESS": {
      if (
        !isReducerRequestCurrent(
          state,
          action.request,
          action.currentSession,
          action.currentEventId
        )
      ) {
        return state;
      }
      return {
        ...state,
        activeRequestId: null,
        isSuccess: true,
        errorMsg: "",
        loading: false,
      };
    }

    case "SUBMIT_RESOLVE_ERROR": {
      if (
        !isReducerRequestCurrent(
          state,
          action.request,
          action.currentSession,
          action.currentEventId
        )
      ) {
        return state;
      }
      return {
        ...state,
        activeRequestId: null,
        errorMsg: action.errorMsg,
        loading: false,
      };
    }

    case "SUBMIT_FINISH": {
      if (
        !isReducerRequestCurrent(
          state,
          action.request,
          action.currentSession,
          action.currentEventId
        )
      ) {
        return state;
      }
      return {
        ...state,
        activeRequestId: null,
        loading: false,
      };
    }

    case "SUBMIT_SUCCESS": {
      const base = selectEffectiveModalFormState(
        state,
        action.session,
        action.eventId
      );
      return {
        ...base,
        isSuccess: true,
        errorMsg: "",
        loading: false,
        activeRequestId: null,
      };
    }

    case "EXPLICIT_RESET":
      return action.session
        ? createMemberSeededState(action.session, action.eventId)
        : createInitialModalState(action.eventId);

    case "RESET_TRANSIENT":
      if (
        !state.isSuccess &&
        !state.errorMsg &&
        !state.loading &&
        state.activeRequestId === null
      ) {
        return state;
      }
      return {
        ...state,
        isSuccess: false,
        errorMsg: "",
        loading: false,
        activeRequestId: null,
      };
  }
}

export interface GuardedRegistrationSubmitParams {
  request: SubmissionRequestOwnership;
  submitFn: () => Promise<{ success: boolean; message?: string }>;
  getLiveContext: () => LiveModalContext;
  readLatestSession: () => ParsedMemberSession | null;
  dispatch: (action: EventRegistrationFormAction) => void;
  clearActiveRequestIfMatch: (requestId: number) => void;
  defaultFailureMessage: string;
  defaultErrorMessage: string;
  onSuccess?: () => void;
}

function isCurrentSubmitTarget(
  request: SubmissionRequestOwnership,
  live: LiveModalContext,
  latestSession: ParsedMemberSession | null
): boolean {
  const latestOwnerKey = latestSession?.memberKey ?? null;
  return (
    isSubmissionOwnershipValid(request, live) &&
    latestOwnerKey === request.ownerKey
  );
}

/**
 * Coordinates an in-flight registration submission using strict request ownership.
 * Guarantees stale requests (after logout, account switch, workshop switch,
 * newer submission, modal close, or unmount) cannot mutate active UI state or fire onSuccess.
 * Intentionally does NOT abort or retry server requests.
 */
export async function runGuardedRegistrationSubmit(
  params: GuardedRegistrationSubmitParams
): Promise<boolean> {
  const {
    request,
    submitFn,
    getLiveContext,
    readLatestSession,
    dispatch,
    clearActiveRequestIfMatch,
    defaultFailureMessage,
    defaultErrorMessage,
    onSuccess,
  } = params;

  try {
    const res = await submitFn();
    const live = getLiveContext();
    const currentSession = readLatestSession();

    if (!res.success) {
      throw new Error(res.message || defaultFailureMessage);
    }

    if (!isCurrentSubmitTarget(request, live, currentSession)) {
      clearActiveRequestIfMatch(request.requestId);
      if (
        live.isMounted &&
        live.ownerKey !== (currentSession?.memberKey ?? null)
      ) {
        dispatch({
          type: "SYNC_SESSION",
          session: currentSession,
          eventId: live.eventId,
        });
      }
      return false;
    }

    clearActiveRequestIfMatch(request.requestId);
    dispatch({
      type: "SUBMIT_RESOLVE_SUCCESS",
      request,
      currentSession,
      currentEventId: live.eventId,
    });
    if (onSuccess) {
      onSuccess();
    }
    return true;
  } catch (err: unknown) {
    const live = getLiveContext();
    const currentSession = readLatestSession();

    if (!isCurrentSubmitTarget(request, live, currentSession)) {
      clearActiveRequestIfMatch(request.requestId);
      if (
        live.isMounted &&
        live.ownerKey !== (currentSession?.memberKey ?? null)
      ) {
        dispatch({
          type: "SYNC_SESSION",
          session: currentSession,
          eventId: live.eventId,
        });
      }
      return false;
    }

    clearActiveRequestIfMatch(request.requestId);
    dispatch({
      type: "SUBMIT_RESOLVE_ERROR",
      request,
      currentSession,
      currentEventId: live.eventId,
      errorMsg: err instanceof Error ? err.message : defaultErrorMessage,
    });
    return false;
  } finally {
    const live = getLiveContext();
    const currentSession = readLatestSession();

    clearActiveRequestIfMatch(request.requestId);

    if (isCurrentSubmitTarget(request, live, currentSession)) {
      dispatch({
        type: "SUBMIT_FINISH",
        request,
        currentSession,
        currentEventId: live.eventId,
      });
    }
  }
}
