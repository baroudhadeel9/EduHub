import assert from "node:assert/strict";
import test from "node:test";
import {
  createInitialModalState,
  type EventRegistrationFormAction,
  type EventRegistrationFormState,
  getMemberRegistrationSessionSnapshot,
  type LiveModalContext,
  MEMBER_SESSION_CHANGE_EVENT,
  MEMBER_STORAGE_KEY,
  modalFormReducer,
  type ParsedMemberSession,
  parseMemberSessionRaw,
  readMemberSession,
  runGuardedRegistrationSubmit,
  selectEffectiveModalFormState,
  subscribeToMemberRegistrationSession,
  type SubmissionRequestOwnership,
} from "../eventRegistrationSession";

const memberASessionRaw = JSON.stringify({
  token: "token-member-a",
  member: {
    id: "101",
    name: "Amina Al-Masri",
    phone: "0591111111",
    email: "amina@eduhub.ps",
    gender: "female",
    specialty: "Computer Engineering",
    university: "IUG",
  },
});

const memberBSessionRaw = JSON.stringify({
  token: "token-member-b",
  member: {
    id: "202",
    name: "Bilal Nasser",
    email: "bilal@eduhub.ps",
    gender: "male",
  },
});

function installMockBrowserEnvironment(initialStorage: Record<string, string> = {}) {
  const storageMap = new Map<string, string>(Object.entries(initialStorage));
  const windowListeners = new Map<string, Set<(event: unknown) => void>>();
  const documentListeners = new Map<string, Set<(event: unknown) => void>>();

  const localStorageMock = {
    getItem(key: string) {
      return storageMap.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      storageMap.set(key, String(value));
    },
    removeItem(key: string) {
      storageMap.delete(key);
    },
    clear() {
      storageMap.clear();
    },
  };

  class MockEvent {
    type: string;
    constructor(type: string) {
      this.type = type;
    }
  }

  class MockStorageEvent extends MockEvent {
    key: string | null;
    newValue: string | null;
    constructor(type: string, init?: { key?: string | null; newValue?: string | null }) {
      super(type);
      this.key = init?.key !== undefined ? init.key : null;
      this.newValue = init?.newValue !== undefined ? init.newValue : null;
    }
  }

  const windowMock = {
    localStorage: localStorageMock,
    location: { protocol: "http:" },
    addEventListener(type: string, listener: (event: unknown) => void) {
      if (!windowListeners.has(type)) windowListeners.set(type, new Set());
      windowListeners.get(type)!.add(listener);
    },
    removeEventListener(type: string, listener: (event: unknown) => void) {
      windowListeners.get(type)?.delete(listener);
    },
    dispatchEvent(event: { type: string }) {
      const set = windowListeners.get(event.type);
      if (set) {
        for (const listener of [...set]) {
          listener(event);
        }
      }
      return true;
    },
  };

  const documentMock = {
    visibilityState: "visible",
    cookie: "",
    addEventListener(type: string, listener: (event: unknown) => void) {
      if (!documentListeners.has(type)) documentListeners.set(type, new Set());
      documentListeners.get(type)!.add(listener);
    },
    removeEventListener(type: string, listener: (event: unknown) => void) {
      documentListeners.get(type)?.delete(listener);
    },
    dispatchEvent(event: { type: string }) {
      const set = documentListeners.get(event.type);
      if (set) {
        for (const listener of [...set]) {
          listener(event);
        }
      }
      return true;
    },
  };

  const g = globalThis as Record<string, unknown>;
  const prevWindow = g.window;
  const prevDocument = g.document;
  const prevEvent = g.Event;
  const prevLocalStorage = g.localStorage;

  g.window = windowMock;
  g.document = documentMock;
  g.localStorage = localStorageMock;
  g.Event = MockEvent;

  return {
    localStorageMock,
    windowMock,
    documentMock,
    MockEvent,
    MockStorageEvent,
    restore() {
      if (prevWindow === undefined) delete g.window;
      else g.window = prevWindow;
      if (prevDocument === undefined) delete g.document;
      else g.document = prevDocument;
      if (prevEvent === undefined) delete g.Event;
      else g.Event = prevEvent;
      if (prevLocalStorage === undefined) delete g.localStorage;
      else g.localStorage = prevLocalStorage;
    },
  };
}

test("Member A logs out: clears all Member A personal data, answers, and isMember flag", () => {
  const sessionA = parseMemberSessionRaw(memberASessionRaw);
  assert.ok(sessionA);

  let state = createInitialModalState(10);
  state = modalFormReducer(state, {
    type: "OPEN_OR_EVENT_CHANGE",
    session: sessionA,
    eventId: 10,
  });

  assert.equal(state.name, "Amina Al-Masri");
  assert.equal(state.phone, "0591111111");
  assert.equal(state.email, "amina@eduhub.ps");
  assert.equal(state.gender, "أنثى");
  assert.equal(state.specialty, "Computer Engineering");
  assert.equal(state.university, "IUG");
  assert.equal(state.isMember, true);

  // Member fills workshop-specific fields before logging out
  state = modalFormReducer(state, {
    type: "UPDATE_FIELD",
    field: "age",
    value: "22",
    session: sessionA,
    eventId: 10,
  });
  state = modalFormReducer(state, {
    type: "UPDATE_FIELD",
    field: "motivation",
    value: "Interested in workshop 10",
    session: sessionA,
    eventId: 10,
  });
  state = modalFormReducer(state, {
    type: "SET_CUSTOM_ANSWER",
    questionId: "q1",
    value: "Portfolio link",
    session: sessionA,
    eventId: 10,
  });

  // Immediate render selector clears synchronously on logout even before effect commit
  const renderAfterLogout = selectEffectiveModalFormState(state, null, 10);
  assert.equal(renderAfterLogout.name, "");
  assert.equal(renderAfterLogout.phone, "");
  assert.equal(renderAfterLogout.email, "");
  assert.equal(renderAfterLogout.age, "");
  assert.equal(renderAfterLogout.gender, "ذكر");
  assert.equal(renderAfterLogout.specialty, "");
  assert.equal(renderAfterLogout.university, "");
  assert.equal(renderAfterLogout.motivation, "");
  assert.deepEqual(renderAfterLogout.customAnswers, {});
  assert.equal(renderAfterLogout.isMember, false);

  // Effect commit wipes persistent state so subsequent re-login starts clean
  state = modalFormReducer(state, {
    type: "SYNC_SESSION",
    session: null,
    eventId: 10,
  });
  assert.equal(state.ownerKey, null);
  assert.equal(state.isMember, false);

  state = modalFormReducer(state, {
    type: "OPEN_OR_EVENT_CHANGE",
    session: sessionA,
    eventId: 10,
  });
  assert.equal(state.name, "Amina Al-Masri");
  assert.equal(state.age, "");
  assert.equal(state.motivation, "");
  assert.deepEqual(state.customAnswers, {});
});

test("Member A switches to Member B without page reload: purges Member A fields missing on Member B", () => {
  const sessionA = parseMemberSessionRaw(memberASessionRaw);
  const sessionB = parseMemberSessionRaw(memberBSessionRaw);
  assert.ok(sessionA && sessionB);

  let state = createInitialModalState(1);
  state = modalFormReducer(state, {
    type: "OPEN_OR_EVENT_CHANGE",
    session: sessionA,
    eventId: 1,
  });
  state = modalFormReducer(state, {
    type: "UPDATE_FIELD",
    field: "age",
    value: "24",
    session: sessionA,
    eventId: 1,
  });
  state = modalFormReducer(state, {
    type: "UPDATE_FIELD",
    field: "motivation",
    value: "Amina private motivation",
    session: sessionA,
    eventId: 1,
  });

  // Switch directly from Member A to Member B (who has no phone/specialty/university)
  state = modalFormReducer(state, {
    type: "SYNC_SESSION",
    session: sessionB,
    eventId: 1,
  });

  assert.equal(state.ownerKey, sessionB.memberKey);
  assert.equal(state.name, "Bilal Nasser");
  assert.equal(state.email, "bilal@eduhub.ps");
  assert.equal(state.phone, "");
  assert.equal(state.specialty, "");
  assert.equal(state.university, "");
  assert.equal(state.gender, "ذكر");
  assert.equal(state.age, "");
  assert.equal(state.motivation, "");
  assert.equal(state.isMember, true);
});

test("Session removed while modal is open: responds to storage, custom event, focus, and clears before submit", () => {
  const env = installMockBrowserEnvironment({
    [MEMBER_STORAGE_KEY]: memberASessionRaw,
  });

  try {
    let notifications = 0;
    const unsubscribe = subscribeToMemberRegistrationSession(() => {
      notifications += 1;
    });

    const initialSnapshot = getMemberRegistrationSessionSnapshot();
    assert.ok(initialSnapshot);
    assert.equal(initialSnapshot.email, "amina@eduhub.ps");

    // Unrelated localStorage key must NOT trigger member session listener
    env.windowMock.dispatchEvent(
      new env.MockStorageEvent("storage", {
        key: "eduhub_user_locale",
        newValue: "en",
      })
    );
    assert.equal(notifications, 0);

    // Cross-tab removal of member session triggers listener immediately
    env.localStorageMock.removeItem(MEMBER_STORAGE_KEY);
    env.windowMock.dispatchEvent(
      new env.MockStorageEvent("storage", {
        key: MEMBER_STORAGE_KEY,
        newValue: null,
      })
    );
    assert.equal(notifications, 1);
    assert.equal(getMemberRegistrationSessionSnapshot(), null);

    // Re-populate Member B and dispatch same-tab custom session event
    env.localStorageMock.setItem(MEMBER_STORAGE_KEY, memberBSessionRaw);
    env.windowMock.dispatchEvent(new env.MockEvent(MEMBER_SESSION_CHANGE_EVENT));
    assert.equal(notifications, 2);
    assert.equal(getMemberRegistrationSessionSnapshot()?.email, "bilal@eduhub.ps");

    // localStorage.clear() (StorageEvent.key === null) also triggers update
    env.localStorageMock.clear();
    env.windowMock.dispatchEvent(
      new env.MockStorageEvent("storage", { key: null, newValue: null })
    );
    assert.equal(notifications, 3);
    assert.equal(getMemberRegistrationSessionSnapshot(), null);

    // Focus/visibility also notify when checking session
    env.windowMock.dispatchEvent(new env.MockEvent("focus"));
    assert.equal(notifications, 4);

    // Verify submit-time reconciliation clears stale Member A state if removed silently
    let modalState = modalFormReducer(createInitialModalState(5), {
      type: "OPEN_OR_EVENT_CHANGE",
      session: parseMemberSessionRaw(memberASessionRaw),
      eventId: 5,
    });
    assert.equal(modalState.isMember, true);
    const silentLatest = readMemberSession(env.localStorageMock);
    assert.equal(silentLatest, null);
    modalState = modalFormReducer(modalState, {
      type: "SYNC_SESSION",
      session: silentLatest,
      eventId: 5,
      errorNotice: "Session ended",
    });
    assert.equal(modalState.name, "");
    assert.equal(modalState.isMember, false);
    assert.equal(modalState.errorMsg, "Session ended");

    unsubscribe();
  } finally {
    env.restore();
  }
});

test("Same member opens another workshop: resets workshop-only state while preserving active member fields", () => {
  const sessionA = parseMemberSessionRaw(memberASessionRaw);
  assert.ok(sessionA);

  let state = createInitialModalState(101);
  state = modalFormReducer(state, {
    type: "OPEN_OR_EVENT_CHANGE",
    session: sessionA,
    eventId: 101,
  });
  state = modalFormReducer(state, {
    type: "UPDATE_FIELD",
    field: "age",
    value: "25",
    session: sessionA,
    eventId: 101,
  });
  state = modalFormReducer(state, {
    type: "SET_CUSTOM_ANSWER",
    questionId: "q_ws1",
    value: "Workshop 1 answer",
    session: sessionA,
    eventId: 101,
  });
  state = modalFormReducer(state, {
    type: "SUBMIT_SUCCESS",
    session: sessionA,
    eventId: 101,
  });
  assert.equal(state.isSuccess, true);

  // Quota/token update for SAME member must not reset active fields
  const refreshedSameMember = parseMemberSessionRaw(
    JSON.stringify({
      token: "token-member-a-rotated",
      member: {
        id: "101",
        name: "Amina Al-Masri",
        phone: "0591111111",
        email: "amina@eduhub.ps",
        hoursUsed: 12,
      },
    })
  );
  assert.ok(refreshedSameMember);
  assert.equal(refreshedSameMember.memberKey, sessionA.memberKey);

  const afterTokenRotate = modalFormReducer(state, {
    type: "SYNC_SESSION",
    session: refreshedSameMember,
    eventId: 101,
  });
  assert.equal(afterTokenRotate, state);

  // Opening a different workshop (id: 202) resets success/errors/customAnswers cleanly
  const nextWorkshop = modalFormReducer(afterTokenRotate, {
    type: "OPEN_OR_EVENT_CHANGE",
    session: refreshedSameMember,
    eventId: 202,
  });
  assert.equal(nextWorkshop.eventId, 202);
  assert.equal(nextWorkshop.isSuccess, false);
  assert.equal(nextWorkshop.errorMsg, "");
  assert.deepEqual(nextWorkshop.customAnswers, {});
  assert.equal(nextWorkshop.name, "Amina Al-Masri");
  assert.equal(nextWorkshop.email, "amina@eduhub.ps");
  assert.equal(nextWorkshop.age, "25");
  assert.equal(nextWorkshop.specialty, "Computer Engineering");
  assert.equal(nextWorkshop.isMember, true);
});

test("Visitor enters info without login: preserved across reopen and workshop change until explicit reset", () => {
  let state = createInitialModalState(1);

  state = modalFormReducer(state, {
    type: "UPDATE_FIELD",
    field: "name",
    value: "Tariq Visitor",
    session: null,
    eventId: 1,
  });
  state = modalFormReducer(state, {
    type: "UPDATE_FIELD",
    field: "phone",
    value: "0598888888",
    session: null,
    eventId: 1,
  });
  state = modalFormReducer(state, {
    type: "UPDATE_FIELD",
    field: "email",
    value: "tariq@visitor.ps",
    session: null,
    eventId: 1,
  });
  state = modalFormReducer(state, {
    type: "UPDATE_FIELD",
    field: "age",
    value: "21",
    session: null,
    eventId: 1,
  });
  state = modalFormReducer(state, {
    type: "SET_GENDER",
    value: "ذكر",
    session: null,
    eventId: 1,
  });
  state = modalFormReducer(state, {
    type: "UPDATE_FIELD",
    field: "specialty",
    value: "Nursing",
    session: null,
    eventId: 1,
  });
  state = modalFormReducer(state, {
    type: "UPDATE_FIELD",
    field: "university",
    value: "Al-Azhar",
    session: null,
    eventId: 1,
  });
  state = modalFormReducer(state, {
    type: "UPDATE_FIELD",
    field: "motivation",
    value: "Learn new clinical skills",
    session: null,
    eventId: 1,
  });
  state = modalFormReducer(state, {
    type: "SET_CUSTOM_ANSWER",
    questionId: "q_ws1",
    value: "Yes",
    session: null,
    eventId: 1,
  });

  // Reopen same workshop without submitting: visitor draft & same-workshop answers intact
  state = modalFormReducer(state, {
    type: "OPEN_OR_EVENT_CHANGE",
    session: null,
    eventId: 1,
  });
  assert.equal(state.name, "Tariq Visitor");
  assert.equal(state.phone, "0598888888");
  assert.equal(state.email, "tariq@visitor.ps");
  assert.equal(state.customAnswers.q_ws1, "Yes");

  // Open another workshop as visitor: preserves visitor info, clears workshop-specific customAnswers
  state = modalFormReducer(state, {
    type: "OPEN_OR_EVENT_CHANGE",
    session: null,
    eventId: 2,
  });
  assert.equal(state.name, "Tariq Visitor");
  assert.equal(state.phone, "0598888888");
  assert.equal(state.email, "tariq@visitor.ps");
  assert.equal(state.age, "21");
  assert.equal(state.specialty, "Nursing");
  assert.equal(state.university, "Al-Azhar");
  assert.equal(state.motivation, "Learn new clinical skills");
  assert.equal(state.isMember, false);
  assert.deepEqual(state.customAnswers, {});

  // Explicit reset clears visitor form completely
  state = modalFormReducer(state, {
    type: "EXPLICIT_RESET",
    session: null,
    eventId: 2,
  });
  assert.equal(state.name, "");
  assert.equal(state.phone, "");
  assert.equal(state.email, "");
  assert.equal(state.age, "");
  assert.equal(state.specialty, "");
  assert.equal(state.university, "");
  assert.equal(state.motivation, "");
  assert.equal(state.isMember, false);
});

test("Invalid or malformed session data: handled safely without crashing or leaking member state", () => {
  const malformedPayloads = [
    null,
    "",
    "   ",
    "{broken json",
    "null",
    "123",
    '"just-a-string"',
    "[]",
    "{}",
    JSON.stringify({ token: "only-token-no-member" }),
    JSON.stringify({ token: "", member: { name: "Ali", email: "ali@eduhub.ps" } }),
    JSON.stringify({ token: 123, member: { name: "Ali", email: "ali@eduhub.ps" } }),
    JSON.stringify({ token: "t1", member: null }),
    JSON.stringify({ token: "t1", member: "bad-member" }),
    JSON.stringify({ token: "t1", member: { id: {}, name: "Ali", email: "a@b.ps" } }),
    JSON.stringify({ token: "t1", member: { name: 123, email: "a@b.ps" } }),
    JSON.stringify({ token: "t1", member: { name: "   ", email: "   " } }),
  ];

  for (const raw of malformedPayloads) {
    assert.equal(parseMemberSessionRaw(raw), null);
  }

  // Throwing storage reader must not throw
  const throwingStorage = {
    getItem() {
      throw new Error("SecurityError: storage disabled");
    },
  };
  assert.equal(readMemberSession(throwingStorage), null);

  // If storage previously belonged to Member A and gets corrupted, Member A data is cleared
  const sessionA = parseMemberSessionRaw(memberASessionRaw);
  assert.ok(sessionA);
  let state = modalFormReducer(createInitialModalState(1), {
    type: "OPEN_OR_EVENT_CHANGE",
    session: sessionA,
    eventId: 1,
  });
  assert.equal(state.isMember, true);

  const corrupted = parseMemberSessionRaw("{broken");
  assert.equal(corrupted, null);
  state = modalFormReducer(state, {
    type: "SYNC_SESSION",
    session: corrupted,
    eventId: 1,
  });
  assert.equal(state.name, "");
  assert.equal(state.email, "");
  assert.equal(state.isMember, false);
});

interface DeferredSubmit {
  promise: Promise<{ success: boolean; message?: string }>;
  resolve: (value: { success: boolean; message?: string }) => void;
  reject: (reason?: unknown) => void;
}

function createDeferredSubmit(): DeferredSubmit {
  let resolve!: (value: { success: boolean; message?: string }) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<{ success: boolean; message?: string }>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function createModalSubmissionHarness(
  initialSession: ParsedMemberSession | null,
  initialEventId: number | null
) {
  let currentSession = initialSession;
  let syncedSession = initialSession;
  let currentEventId = initialEventId;
  let isMounted = true;
  let isOpen = true;
  let nextRequestId = 0;
  let activeRequest: SubmissionRequestOwnership | null = null;
  let state: EventRegistrationFormState = initialSession
    ? modalFormReducer(createInitialModalState(initialEventId), {
        type: "OPEN_OR_EVENT_CHANGE",
        session: initialSession,
        eventId: initialEventId,
      })
    : createInitialModalState(initialEventId);
  const dispatchedActions: EventRegistrationFormAction[] = [];
  let onSuccessCalls = 0;
  let submitCalls = 0;

  const dispatch = (action: EventRegistrationFormAction) => {
    dispatchedActions.push(action);
    state = modalFormReducer(state, action);
  };

  const getLiveContext = (): LiveModalContext => ({
    isMounted,
    isOpen,
    eventId: currentEventId,
    ownerKey: syncedSession?.memberKey ?? null,
    activeRequestId: activeRequest?.requestId ?? null,
  });

  const startSubmit = (deferred: DeferredSubmit) => {
    const request: SubmissionRequestOwnership = {
      requestId: ++nextRequestId,
      ownerKey: currentSession?.memberKey ?? null,
      eventId: currentEventId,
    };
    activeRequest = request;
    dispatch({
      type: "SUBMIT_START",
      request,
      session: currentSession,
    });

    const completion = runGuardedRegistrationSubmit({
      request,
      submitFn: () => {
        submitCalls += 1;
        return deferred.promise;
      },
      getLiveContext,
      readLatestSession: () => currentSession,
      dispatch,
      clearActiveRequestIfMatch: (id) => {
        if (activeRequest?.requestId === id) {
          activeRequest = null;
        }
      },
      defaultFailureMessage: "Registration failed.",
      defaultErrorMessage: "An error occurred",
      onSuccess: () => {
        onSuccessCalls += 1;
      },
    });

    return { request, completion };
  };

  return {
    getState: () => selectEffectiveModalFormState(state, syncedSession, currentEventId),
    getRawState: () => state,
    getActiveRequest: () => activeRequest,
    getOnSuccessCalls: () => onSuccessCalls,
    getSubmitCalls: () => submitCalls,
    getDispatchedCount: () => dispatchedActions.length,
    dispatch,
    startSubmit,
    setSessionSynced: (session: ParsedMemberSession | null) => {
      currentSession = session;
      syncedSession = session;
      if (activeRequest && activeRequest.ownerKey !== (session?.memberKey ?? null)) {
        activeRequest = null;
      }
      dispatch({
        type: "SYNC_SESSION",
        session,
        eventId: currentEventId,
      });
    },
    setSessionSilently: (session: ParsedMemberSession | null) => {
      currentSession = session;
    },
    switchWorkshop: (eventId: number) => {
      currentEventId = eventId;
      isOpen = true;
      if (activeRequest && activeRequest.eventId !== eventId) {
        activeRequest = null;
      }
      dispatch({
        type: "OPEN_OR_EVENT_CHANGE",
        session: syncedSession,
        eventId,
      });
    },
    closeModal: () => {
      isOpen = false;
      activeRequest = null;
      dispatch({ type: "RESET_TRANSIENT" });
    },
    unmountModal: () => {
      isMounted = false;
      activeRequest = null;
    },
  };
}

test("Async race 1: Member A submits, logs out during flight, and stale rejection/failure cannot pollute visitor form", async () => {
  const sessionA = parseMemberSessionRaw(memberASessionRaw);
  assert.ok(sessionA);

  // 1a. Synced logout before in-flight rejection
  const harnessSynced = createModalSubmissionHarness(sessionA, 1);
  const deferred1 = createDeferredSubmit();
  const { completion: completion1 } = harnessSynced.startSubmit(deferred1);

  assert.equal(harnessSynced.getState().loading, true);
  assert.equal(harnessSynced.getState().ownerKey, sessionA.memberKey);

  harnessSynced.setSessionSynced(null);
  assert.equal(harnessSynced.getState().ownerKey, null);
  assert.equal(harnessSynced.getState().name, "");
  assert.equal(harnessSynced.getState().loading, false);

  deferred1.reject(new Error("Stale server timeout for Member A"));
  const resolved1 = await completion1;

  assert.equal(resolved1, false);
  assert.equal(harnessSynced.getState().ownerKey, null);
  assert.equal(harnessSynced.getState().name, "");
  assert.equal(harnessSynced.getState().email, "");
  assert.equal(harnessSynced.getState().errorMsg, "");
  assert.equal(harnessSynced.getState().loading, false);
  assert.equal(harnessSynced.getState().isSuccess, false);
  assert.equal(harnessSynced.getOnSuccessCalls(), 0);
  assert.equal(harnessSynced.getSubmitCalls(), 1);

  // 1b. Un-notified/silent storage logout before React re-renders, then rejection
  const harnessSilent = createModalSubmissionHarness(sessionA, 1);
  const deferred2 = createDeferredSubmit();
  const { completion: completion2 } = harnessSilent.startSubmit(deferred2);

  harnessSilent.setSessionSilently(null);
  deferred2.reject(new Error("Unauthorized for Member A"));
  const resolved2 = await completion2;

  assert.equal(resolved2, false);
  assert.equal(harnessSilent.getRawState().ownerKey, null);
  assert.equal(harnessSilent.getRawState().name, "");
  assert.equal(harnessSilent.getRawState().errorMsg, "");
  assert.equal(harnessSilent.getRawState().loading, false);
  assert.equal(harnessSilent.getRawState().isSuccess, false);
  assert.equal(harnessSilent.getOnSuccessCalls(), 0);
});

test("Async race 2: Member A submits, switches to Member B during flight, and Member A settlement cannot affect Member B", async () => {
  const sessionA = parseMemberSessionRaw(memberASessionRaw);
  const sessionB = parseMemberSessionRaw(memberBSessionRaw);
  assert.ok(sessionA && sessionB);

  // 2a. Stale Member A rejection must not set error on Member B
  const harnessReject = createModalSubmissionHarness(sessionA, 10);
  const deferredA1 = createDeferredSubmit();
  const { completion: completionA1 } = harnessReject.startSubmit(deferredA1);

  harnessReject.setSessionSynced(sessionB);
  assert.equal(harnessReject.getState().ownerKey, sessionB.memberKey);
  assert.equal(harnessReject.getState().name, "Bilal Nasser");
  assert.equal(harnessReject.getState().loading, false);

  deferredA1.reject(new Error("Registration failed for A"));
  assert.equal(await completionA1, false);

  assert.equal(harnessReject.getState().ownerKey, sessionB.memberKey);
  assert.equal(harnessReject.getState().name, "Bilal Nasser");
  assert.equal(harnessReject.getState().email, "bilal@eduhub.ps");
  assert.equal(harnessReject.getState().errorMsg, "");
  assert.equal(harnessReject.getState().isSuccess, false);
  assert.equal(harnessReject.getState().loading, false);
  assert.equal(harnessReject.getOnSuccessCalls(), 0);

  // 2b. Stale Member A success must not mark Member B succeeded or call onSuccess
  const harnessSuccess = createModalSubmissionHarness(sessionA, 10);
  const deferredA2 = createDeferredSubmit();
  const { completion: completionA2 } = harnessSuccess.startSubmit(deferredA2);

  harnessSuccess.setSessionSynced(sessionB);
  deferredA2.resolve({ success: true });
  assert.equal(await completionA2, false);

  assert.equal(harnessSuccess.getState().ownerKey, sessionB.memberKey);
  assert.equal(harnessSuccess.getState().isSuccess, false);
  assert.equal(harnessSuccess.getState().loading, false);
  assert.equal(harnessSuccess.getOnSuccessCalls(), 0);
});

test("Async race 3: Workshop 1 submits, switches to Workshop 2 before settling, and old resolution leaves Workshop 2 untouched", async () => {
  const sessionA = parseMemberSessionRaw(memberASessionRaw);
  assert.ok(sessionA);

  const harness = createModalSubmissionHarness(sessionA, 1);
  harness.dispatch({
    type: "SET_CUSTOM_ANSWER",
    questionId: "q_ws1",
    value: "Workshop 1 Answer",
    session: sessionA,
    eventId: 1,
  });

  const deferredWs1 = createDeferredSubmit();
  const { completion: ws1Completion } = harness.startSubmit(deferredWs1);
  assert.equal(harness.getState().loading, true);

  harness.switchWorkshop(2);
  assert.equal(harness.getState().eventId, 2);
  assert.equal(harness.getState().loading, false);
  assert.equal(harness.getState().isSuccess, false);
  assert.deepEqual(harness.getState().customAnswers, {});

  deferredWs1.resolve({ success: true });
  const ws1Result = await ws1Completion;

  assert.equal(ws1Result, false);
  assert.equal(harness.getState().eventId, 2);
  assert.equal(harness.getState().ownerKey, sessionA.memberKey);
  assert.equal(harness.getState().isSuccess, false);
  assert.equal(harness.getState().loading, false);
  assert.equal(harness.getState().errorMsg, "");
  assert.equal(harness.getOnSuccessCalls(), 0);
});

test("Async race 4: Newer submission starts before older finishes; older reject/resolve cannot clear newer loading or state", async () => {
  const sessionA = parseMemberSessionRaw(memberASessionRaw);
  const sessionB = parseMemberSessionRaw(memberBSessionRaw);
  assert.ok(sessionA && sessionB);

  // 4a. Member A submits on Workshop 1 -> switches to Member B who submits -> older A rejects
  const harnessCrossAccount = createModalSubmissionHarness(sessionA, 1);
  const deferredOldReject = createDeferredSubmit();
  const { request: oldReq1, completion: oldComp1 } =
    harnessCrossAccount.startSubmit(deferredOldReject);

  harnessCrossAccount.setSessionSynced(sessionB);
  const deferredNewB = createDeferredSubmit();
  const { request: newReqB, completion: newCompB } =
    harnessCrossAccount.startSubmit(deferredNewB);

  assert.equal(harnessCrossAccount.getState().loading, true);
  assert.equal(harnessCrossAccount.getState().activeRequestId, newReqB.requestId);
  assert.notEqual(oldReq1.requestId, newReqB.requestId);

  deferredOldReject.reject(new Error("Old request 1 failed"));
  assert.equal(await oldComp1, false);

  // Newer Member B request MUST still be loading cleanly without error
  assert.equal(harnessCrossAccount.getState().loading, true);
  assert.equal(harnessCrossAccount.getState().errorMsg, "");
  assert.equal(harnessCrossAccount.getState().isSuccess, false);
  assert.equal(harnessCrossAccount.getState().activeRequestId, newReqB.requestId);
  assert.equal(harnessCrossAccount.getActiveRequest()?.requestId, newReqB.requestId);
  assert.equal(harnessCrossAccount.getOnSuccessCalls(), 0);

  // Now newer Member B request finishes cleanly
  deferredNewB.resolve({ success: true });
  assert.equal(await newCompB, true);
  assert.equal(harnessCrossAccount.getState().loading, false);
  assert.equal(harnessCrossAccount.getState().isSuccess, true);
  assert.equal(harnessCrossAccount.getState().errorMsg, "");
  assert.equal(harnessCrossAccount.getState().activeRequestId, null);
  assert.equal(harnessCrossAccount.getOnSuccessCalls(), 1);

  // 4b. Overlapping submissions on same account across workshops (or rapid supersede):
  // older RESOLVE must not clear newer loading or prematurely fire onSuccess
  const harnessSameAccount = createModalSubmissionHarness(sessionA, 5);
  const deferredOldResolve = createDeferredSubmit();
  const { request: oldReq2, completion: oldComp2 } =
    harnessSameAccount.startSubmit(deferredOldResolve);

  const deferredNewSame = createDeferredSubmit();
  const { request: newReq2, completion: newComp2 } =
    harnessSameAccount.startSubmit(deferredNewSame);

  deferredOldResolve.resolve({ success: true });
  assert.equal(await oldComp2, false);
  assert.equal(harnessSameAccount.getState().loading, true);
  assert.equal(harnessSameAccount.getState().isSuccess, false);
  assert.equal(harnessSameAccount.getState().activeRequestId, newReq2.requestId);
  assert.equal(harnessSameAccount.getOnSuccessCalls(), 0);

  // Direct reducer checks also refuse stale requestIds
  const guardedState = modalFormReducer(harnessSameAccount.getRawState(), {
    type: "SUBMIT_RESOLVE_ERROR",
    request: oldReq2,
    currentSession: sessionA,
    currentEventId: 5,
    errorMsg: "Should be ignored by reducer",
  });
  assert.equal(guardedState.errorMsg, "");
  assert.equal(guardedState.loading, true);
  assert.equal(guardedState.activeRequestId, newReq2.requestId);

  deferredNewSame.resolve({ success: true });
  assert.equal(await newComp2, true);
  assert.equal(harnessSameAccount.getState().isSuccess, true);
  assert.equal(harnessSameAccount.getState().loading, false);
  assert.equal(harnessSameAccount.getOnSuccessCalls(), 1);
});

test("Async race 5: Current member or visitor on active workshop completes and fails cleanly without retries", async () => {
  const sessionA = parseMemberSessionRaw(memberASessionRaw);
  assert.ok(sessionA);

  // 5a. Member succeeds on active workshop
  const memberHarness = createModalSubmissionHarness(sessionA, 42);
  const deferredMember = createDeferredSubmit();
  const { completion: memberCompletion } = memberHarness.startSubmit(deferredMember);
  assert.equal(memberHarness.getState().loading, true);

  deferredMember.resolve({ success: true });
  assert.equal(await memberCompletion, true);
  assert.equal(memberHarness.getState().isSuccess, true);
  assert.equal(memberHarness.getState().loading, false);
  assert.equal(memberHarness.getState().errorMsg, "");
  assert.equal(memberHarness.getState().activeRequestId, null);
  assert.equal(memberHarness.getOnSuccessCalls(), 1);
  assert.equal(memberHarness.getSubmitCalls(), 1);

  // 5b. Visitor succeeds without session and preserves visitor details
  const visitorHarness = createModalSubmissionHarness(null, 43);
  visitorHarness.dispatch({
    type: "UPDATE_FIELD",
    field: "name",
    value: "Tariq Visitor",
    session: null,
    eventId: 43,
  });
  const deferredVisitor = createDeferredSubmit();
  const { completion: visitorCompletion } = visitorHarness.startSubmit(deferredVisitor);
  assert.equal(visitorHarness.getState().loading, true);

  deferredVisitor.resolve({ success: true });
  assert.equal(await visitorCompletion, true);
  assert.equal(visitorHarness.getState().isSuccess, true);
  assert.equal(visitorHarness.getState().loading, false);
  assert.equal(visitorHarness.getState().name, "Tariq Visitor");
  assert.equal(visitorHarness.getState().isMember, false);
  assert.equal(visitorHarness.getOnSuccessCalls(), 1);
  assert.equal(visitorHarness.getSubmitCalls(), 1);

  // 5c. Active failure ({ success: false }) sets error once and does not call onSuccess or retry
  const failureHarness = createModalSubmissionHarness(sessionA, 44);
  const deferredFail = createDeferredSubmit();
  const { completion: failCompletion } = failureHarness.startSubmit(deferredFail);

  deferredFail.resolve({ success: false, message: "Workshop seats are full" });
  assert.equal(await failCompletion, false);
  assert.equal(failureHarness.getState().isSuccess, false);
  assert.equal(failureHarness.getState().loading, false);
  assert.equal(failureHarness.getState().errorMsg, "Workshop seats are full");
  assert.equal(failureHarness.getState().activeRequestId, null);
  assert.equal(failureHarness.getOnSuccessCalls(), 0);
  assert.equal(failureHarness.getSubmitCalls(), 1);
});

test("Async race 6: Closing modal or unmounting during submission prevents state mutations and onSuccess", async () => {
  const sessionA = parseMemberSessionRaw(memberASessionRaw);
  assert.ok(sessionA);

  // 6a. Modal closes during submission (both resolve and reject)
  const closeSuccessHarness = createModalSubmissionHarness(sessionA, 7);
  const deferredCloseSuccess = createDeferredSubmit();
  const { completion: closeSuccessCompletion } =
    closeSuccessHarness.startSubmit(deferredCloseSuccess);

  closeSuccessHarness.closeModal();
  const dispatchesAtClose = closeSuccessHarness.getDispatchedCount();

  deferredCloseSuccess.resolve({ success: true });
  assert.equal(await closeSuccessCompletion, false);
  assert.equal(closeSuccessHarness.getDispatchedCount(), dispatchesAtClose);
  assert.equal(closeSuccessHarness.getState().isSuccess, false);
  assert.equal(closeSuccessHarness.getState().loading, false);
  assert.equal(closeSuccessHarness.getOnSuccessCalls(), 0);

  const closeRejectHarness = createModalSubmissionHarness(sessionA, 8);
  const deferredCloseReject = createDeferredSubmit();
  const { completion: closeRejectCompletion } =
    closeRejectHarness.startSubmit(deferredCloseReject);

  closeRejectHarness.closeModal();
  const dispatchesAtCloseReject = closeRejectHarness.getDispatchedCount();

  deferredCloseReject.reject(new Error("Closed request error"));
  assert.equal(await closeRejectCompletion, false);
  assert.equal(closeRejectHarness.getDispatchedCount(), dispatchesAtCloseReject);
  assert.equal(closeRejectHarness.getState().errorMsg, "");
  assert.equal(closeRejectHarness.getState().loading, false);
  assert.equal(closeRejectHarness.getOnSuccessCalls(), 0);

  // 6b. Modal unmounts during submission (even if session also silently changed)
  const unmountHarness = createModalSubmissionHarness(sessionA, 9);
  const deferredUnmount = createDeferredSubmit();
  const { completion: unmountCompletion } = unmountHarness.startSubmit(deferredUnmount);

  unmountHarness.unmountModal();
  unmountHarness.setSessionSilently(null);
  const dispatchesAtUnmount = unmountHarness.getDispatchedCount();

  deferredUnmount.resolve({ success: true });
  assert.equal(await unmountCompletion, false);
  assert.equal(unmountHarness.getDispatchedCount(), dispatchesAtUnmount);
  assert.equal(unmountHarness.getOnSuccessCalls(), 0);

  const unmountRejectHarness = createModalSubmissionHarness(sessionA, 11);
  const deferredUnmountReject = createDeferredSubmit();
  const { completion: unmountRejectCompletion } =
    unmountRejectHarness.startSubmit(deferredUnmountReject);

  unmountRejectHarness.unmountModal();
  const dispatchesAtUnmountReject = unmountRejectHarness.getDispatchedCount();

  deferredUnmountReject.reject(new Error("Unmounted failure"));
  assert.equal(await unmountRejectCompletion, false);
  assert.equal(
    unmountRejectHarness.getDispatchedCount(),
    dispatchesAtUnmountReject
  );
  assert.equal(unmountRejectHarness.getOnSuccessCalls(), 0);
});
