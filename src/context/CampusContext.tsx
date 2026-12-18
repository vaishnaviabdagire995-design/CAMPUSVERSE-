import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '../lib/firebase';
import { OFFICIAL_ROOMS } from '../data/campusBlueprint';
import {
  CAMPUS_GRAPH,
  findIndoorRoute,
  type RoutePreference,
} from '../data/navigationGraph';
import {
  DEFAULT_ANNOUNCEMENTS,
  DEFAULT_CHECKPOINTS,
  DEFAULT_LOCATIONS,
} from '../data/seedDefaults';
import type {
  Announcement,
  AppModule,
  CampusLocation,
  CampusRoom,
  FloorLevel,
  NavigationRoute,
  QrCheckpoint,
} from '../types/campus';

const RECENT_SEARCHES_KEY = 'campusverse_recent_rooms_v1';

interface CampusContextValue {
  activeModule: AppModule;
  setActiveModule: (mod: AppModule) => void;

  rooms: CampusRoom[];
  checkpoints: QrCheckpoint[];
  locations: CampusLocation[];
  announcements: Announcement[];
  recentRoomIds: string[];
  recordRecentRoom: (roomId: string) => void;

  selectedFloor: FloorLevel;
  setSelectedFloor: (floor: FloorLevel) => void;
  selectedRoomId: string;
  setSelectedRoomId: (roomId: string) => void;

  startNodeId: string;
  startLabel: string;
  activeCheckpoint: QrCheckpoint | null;
  setStartNode: (nodeId: string, label: string, checkpoint?: QrCheckpoint | null) => void;

  routePreference: RoutePreference;
  setRoutePreference: (pref: RoutePreference) => void;
  activeRoute: NavigationRoute | null;
  isNavigating: boolean;
  currentStepIndex: number;
  setCurrentStepIndex: (idx: number) => void;
  startNavigationToRoom: (roomId: string) => void;
  beginTurnByTurn: () => void;
  endNavigation: () => void;
  inspectRoomOnFloor: (roomId: string) => void;

  // Auth & Admin
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  adminEmails: string[];
  adminChecking: boolean;
  firestoreConnected: boolean;

  signInEmail: (email: string, password: string) => Promise<void>;
  registerEmail: (email: string, password: string) => Promise<void>;
  signInGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  resendVerification: () => Promise<void>;
  refreshUserStatus: () => Promise<void>;

  // Admin Mutations
  saveRoomOverride: (room: Omit<CampusRoom, 'geometry' | 'verificationStatus'> & { verificationStatus?: CampusRoom['verificationStatus'] }) => Promise<void>;
  deleteRoomOverride: (roomId: string) => Promise<void>;
  saveCheckpoint: (cp: QrCheckpoint) => Promise<void>;
  deleteCheckpoint: (cpId: string) => Promise<void>;
  saveLocation: (loc: CampusLocation) => Promise<void>;
  deleteLocation: (locId: string) => Promise<void>;
  saveAnnouncement: (ann: Announcement) => Promise<void>;
  deleteAnnouncement: (annId: string) => Promise<void>;
  updateAdminEmails: (emails: string[]) => Promise<void>;
  refreshFirestoreData: () => Promise<void>;
}

const CampusContext = createContext<CampusContextValue | null>(null);

export function CampusProvider({ children }: { children: React.ReactNode }) {
  const [activeModule, setActiveModule] = useState<AppModule>('dashboard');
  const [selectedFloor, setSelectedFloor] = useState<FloorLevel>(0);
  const [selectedRoomId, setSelectedRoomId] = useState<string>('rm-113');

  const [startNodeId, setStartNodeId] = useState<string>('ext-main-gate');
  const [startLabel, setStartLabel] = useState<string>('Main Gate Reception Checkpoint');
  const [activeCheckpoint, setActiveCheckpoint] = useState<QrCheckpoint | null>(
    DEFAULT_CHECKPOINTS[0]
  );

  const [routePreference, setRoutePreference] = useState<RoutePreference>('balanced');
  const [destRoomId, setDestRoomId] = useState<string>('rm-304');
  const [isNavigating, setIsNavigating] = useState<boolean>(false);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);

  const [recentRoomIds, setRecentRoomIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.slice(0, 6);
      }
    } catch {
      // ignore localStorage errors
    }
    return ['rm-113', 'rm-012', 'rm-304'];
  });

  // Firestore overrides/collections
  const [roomOverrides, setRoomOverrides] = useState<Record<string, Partial<CampusRoom>>>({});
  const [customRooms, setCustomRooms] = useState<CampusRoom[]>([]);
  const [fsCheckpoints, setFsCheckpoints] = useState<QrCheckpoint[] | null>(null);
  const [fsLocations, setFsLocations] = useState<CampusLocation[] | null>(null);
  const [fsAnnouncements, setFsAnnouncements] = useState<Announcement[] | null>(null);

  // Auth & Admin state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminEmails, setAdminEmails] = useState<string[]>([BOOTSTRAPPED_ADMIN_EMAIL]);
  const [adminChecking, setAdminChecking] = useState(false);
  const [firestoreConnected, setFirestoreConnected] = useState(true);

  const recordRecentRoom = useCallback((roomId: string) => {
    setRecentRoomIds((prev) => {
      const next = [roomId, ...prev.filter((id) => id !== roomId)].slice(0, 6);
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  // Merge official AICTE blueprint rooms with Firestore overrides/additions
  const rooms = useMemo<CampusRoom[]>(() => {
    const mergedOfficial = OFFICIAL_ROOMS.map((base) => {
      const ov = roomOverrides[base.id];
      return ov ? { ...base, ...ov } : base;
    });
    const officialIds = new Set(OFFICIAL_ROOMS.map((r) => r.id));
    const extras = customRooms.filter((r) => !officialIds.has(r.id));
    return [...mergedOfficial, ...extras];
  }, [roomOverrides, customRooms]);

  const checkpoints = useMemo<QrCheckpoint[]>(() => {
    if (!fsCheckpoints || fsCheckpoints.length === 0) return DEFAULT_CHECKPOINTS;
    const map = new Map<string, QrCheckpoint>();
    DEFAULT_CHECKPOINTS.forEach((c) => map.set(c.id, c));
    fsCheckpoints.forEach((c) => map.set(c.id, c));
    return Array.from(map.values());
  }, [fsCheckpoints]);

  const locations = useMemo<CampusLocation[]>(() => {
    if (!fsLocations || fsLocations.length === 0) return DEFAULT_LOCATIONS;
    const map = new Map<string, CampusLocation>();
    DEFAULT_LOCATIONS.forEach((l) => map.set(l.id, l));
    fsLocations.forEach((l) => map.set(l.id, l));
    return Array.from(map.values());
  }, [fsLocations]);

  const announcements = useMemo<Announcement[]>(() => {
    if (!fsAnnouncements || fsAnnouncements.length === 0) return DEFAULT_ANNOUNCEMENTS;
    const map = new Map<string, Announcement>();
    DEFAULT_ANNOUNCEMENTS.forEach((a) => map.set(a.id, a));
    fsAnnouncements.forEach((a) => map.set(a.id, a));
    return Array.from(map.values());
  }, [fsAnnouncements]);

  // Active computed route
  const activeRoute = useMemo<NavigationRoute | null>(() => {
    const dest = rooms.find((r) => r.id === destRoomId) || rooms[0];
    if (!dest) return null;
    return findIndoorRoute(startNodeId, dest, routePreference, startLabel);
  }, [rooms, destRoomId, startNodeId, routePreference, startLabel]);

  // Startup connection check & public directory load
  const refreshFirestoreData = useCallback(async () => {
    const fetchBounded = async (colName: 'rooms' | 'checkpoints' | 'locations', maxDocs: number) => {
      try {
        return await getDocs(query(collection(db, colName), limit(maxDocs)));
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, colName);
      }
    };

    const [roomsSnap, cpSnap, locSnap] = await Promise.all([
      fetchBounded('rooms', 150),
      fetchBounded('checkpoints', 80),
      fetchBounded('locations', 80),
    ]);

    const overrides: Record<string, Partial<CampusRoom>> = {};
    const extras: CampusRoom[] = [];
    const officialIds = new Set(OFFICIAL_ROOMS.map((r) => r.id));

    roomsSnap.forEach((d) => {
      const data = d.data() as CampusRoom;
      if (officialIds.has(d.id)) {
        overrides[d.id] = data;
      } else {
        extras.push({
          ...data,
          id: d.id,
          graphNodeId: data.graphNodeId || `f${data.floor}-central`,
          verificationStatus: 'verified',
        });
      }
    });
    setRoomOverrides(overrides);
    setCustomRooms(extras);

    const cps: QrCheckpoint[] = [];
    cpSnap.forEach((d) => cps.push({ ...(d.data() as QrCheckpoint), id: d.id }));
    setFsCheckpoints(cps);

    const locs: CampusLocation[] = [];
    locSnap.forEach((d) => locs.push({ ...(d.data() as CampusLocation), id: d.id }));
    setFsLocations(locs);
  }, []);

  useEffect(() => {
    testFirestoreConnection().then((res) => {
      setFirestoreConnected(res.ok);
    });
    refreshFirestoreData().catch((err) => {
      console.warn('Initial campus Firestore sync deferred:', err);
    });

    try {
      const params = new URLSearchParams(window.location.search);
      const cpParam = params.get('checkpoint') || params.get('cp');
      if (cpParam) {
        const match = DEFAULT_CHECKPOINTS.find(
          (c) =>
            c.id.toUpperCase() === cpParam.toUpperCase() ||
            c.code.toUpperCase() === cpParam.toUpperCase()
        );
        if (match) {
          setStartNodeId(match.nodeId);
          setStartLabel(match.label);
          setActiveCheckpoint(match);
          setSelectedFloor(match.floor);
          setActiveModule('navigation');
        }
      }
      const destParam = params.get('dest');
      if (destParam) {
        const room = OFFICIAL_ROOMS.find(
          (r) =>
            r.id.toLowerCase() === destParam.toLowerCase() ||
            r.roomNumber.toLowerCase() === destParam.toLowerCase()
        );
        if (room) {
          setDestRoomId(room.id);
          setSelectedRoomId(room.id);
          setSelectedFloor(room.floor);
          setActiveModule('navigation');
        }
      }
      const floorParam = params.get('floor');
      if (floorParam !== null) {
        const fNum = Number(floorParam);
        if (Number.isInteger(fNum) && fNum >= 0 && fNum <= 6) {
          setSelectedFloor(fNum as FloorLevel);
          setActiveModule('indoor-map');
        }
      }
      const viewParam = params.get('view') as AppModule | null;
      if (
        viewParam &&
        ['dashboard', 'campus-map', 'indoor-map', 'navigation', 'qr', 'signage', 'admin'].includes(
          viewParam
        )
      ) {
        setActiveModule(viewParam);
      }
    } catch {
      // ignore invalid URL params
    }
  }, [refreshFirestoreData]);

  // Live listener for digital signage & announcements
  useEffect(() => {
    const q = query(collection(db, 'announcements'), limit(50));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: Announcement[] = [];
        snap.forEach((d) => {
          const data = d.data() as Announcement;
          list.push({ ...data, id: d.id });
        });
        setFsAnnouncements(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'announcements');
      }
    );
    return unsub;
  }, []);

  // Auth listener & Admin allowlist check
  const checkAdminRole = useCallback(async (currentUser: User | null) => {
    if (!currentUser || !currentUser.email || !currentUser.emailVerified) {
      setIsAdmin(false);
      return;
    }
    setAdminChecking(true);
    try {
      const allowRef = doc(db, 'adminConfig', 'allowlist');
      const snap = await getDoc(allowRef);
      if (snap.exists()) {
        const data = snap.data();
        const list: string[] = Array.isArray(data?.emails) ? data.emails : [];
        setAdminEmails(list);
        const normalized = currentUser.email.toLowerCase();
        const allowed =
          normalized === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() ||
          list.some((e) => e.toLowerCase() === normalized);
        setIsAdmin(allowed);
      } else {
        const allowed =
          currentUser.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
        setIsAdmin(allowed);
        setAdminEmails([BOOTSTRAPPED_ADMIN_EMAIL]);
      }
    } catch {
      // Non-admin users get permission-denied on adminConfig/allowlist (expected by rules)
      const fallback =
        currentUser.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() &&
        currentUser.emailVerified;
      setIsAdmin(fallback);
    } finally {
      setAdminChecking(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
      checkAdminRole(u);
    });
    return unsub;
  }, [checkAdminRole]);

  // Actions
  const setStartNode = useCallback(
    (nodeId: string, label: string, checkpoint: QrCheckpoint | null = null) => {
      if (!CAMPUS_GRAPH.nodes[nodeId]) return;
      setStartNodeId(nodeId);
      setStartLabel(label);
      setActiveCheckpoint(checkpoint);
      setCurrentStepIndex(0);
    },
    []
  );

  const startNavigationToRoom = useCallback(
    (roomId: string) => {
      const room = rooms.find((r) => r.id === roomId);
      if (!room) return;
      setDestRoomId(room.id);
      setSelectedRoomId(room.id);
      setSelectedFloor(room.floor);
      setCurrentStepIndex(0);
      setIsNavigating(true);
      recordRecentRoom(room.id);
      setActiveModule('navigation');
    },
    [rooms, recordRecentRoom]
  );

  const beginTurnByTurn = useCallback(() => {
    setCurrentStepIndex(0);
    setIsNavigating(true);
  }, []);

  const endNavigation = useCallback(() => {
    setIsNavigating(false);
    setCurrentStepIndex(0);
  }, []);

  const inspectRoomOnFloor = useCallback(
    (roomId: string) => {
      const room = rooms.find((r) => r.id === roomId);
      if (!room) return;
      setSelectedRoomId(room.id);
      setSelectedFloor(room.floor);
      recordRecentRoom(room.id);
      setActiveModule('indoor-map');
    },
    [rooms, recordRecentRoom]
  );

  // Auth methods
  const signInEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const registerEmail = useCallback(async (email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await sendEmailVerification(cred.user);
  }, []);

  const signInGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setIsAdmin(false);
  }, []);

  const resendVerification = useCallback(async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  }, []);

  const refreshUserStatus = useCallback(async () => {
    if (auth.currentUser) {
      await reload(auth.currentUser);
      setUser({ ...auth.currentUser } as User);
      await checkAdminRole(auth.currentUser);
    }
  }, [checkAdminRole]);

  // Admin Firestore Mutations
  const requireUid = () => {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Administrator authentication required.');
    return uid;
  };

  const sanitizeDocId = (rawId: string, prefix: string) => {
    const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64);
    return cleaned || `${prefix}-${Date.now()}`.slice(0, 64);
  };

  const saveRoomOverride = useCallback(
    async (room: Omit<CampusRoom, 'geometry' | 'verificationStatus'> & { verificationStatus?: CampusRoom['verificationStatus'] }) => {
      const uid = requireUid();
      const cleanId = sanitizeDocId(room.id, 'rm');
      const payload = {
        id: cleanId,
        roomNumber: room.roomNumber.trim().slice(0, 32),
        name: room.name.trim().slice(0, 120),
        floor: Number(room.floor),
        wing: room.wing,
        category: room.category,
        department: (room.department || '').trim().slice(0, 100),
        areaSqm: typeof room.areaSqm === 'number' ? room.areaSqm : 0,
        description: (room.description || '').trim().slice(0, 500),
        timings: (room.timings || '').trim().slice(0, 80),
        isAccessible: Boolean(room.isAccessible),
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      };
      try {
        await setDoc(doc(db, 'rooms', cleanId), payload);
        await refreshFirestoreData();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `rooms/${cleanId}`);
      }
    },
    [refreshFirestoreData]
  );

  const deleteRoomOverride = useCallback(
    async (roomId: string) => {
      requireUid();
      try {
        await deleteDoc(doc(db, 'rooms', roomId));
        await refreshFirestoreData();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `rooms/${roomId}`);
      }
    },
    [refreshFirestoreData]
  );

  const saveCheckpoint = useCallback(
    async (cp: QrCheckpoint) => {
      const uid = requireUid();
      const cleanId = sanitizeDocId(cp.id, 'cp');
      const payload = {
        id: cleanId,
        code: cp.code.trim().slice(0, 64),
        label: cp.label.trim().slice(0, 120),
        floor: Number(cp.floor),
        wing: cp.wing,
        nodeId: cp.nodeId.trim().slice(0, 64),
        description: (cp.description || '').trim().slice(0, 300),
        active: Boolean(cp.active),
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      };
      try {
        await setDoc(doc(db, 'checkpoints', cleanId), payload);
        await refreshFirestoreData();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `checkpoints/${cleanId}`);
      }
    },
    [refreshFirestoreData]
  );

  const deleteCheckpoint = useCallback(
    async (cpId: string) => {
      requireUid();
      try {
        await deleteDoc(doc(db, 'checkpoints', cpId));
        await refreshFirestoreData();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `checkpoints/${cpId}`);
      }
    },
    [refreshFirestoreData]
  );

  const saveLocation = useCallback(
    async (loc: CampusLocation) => {
      const uid = requireUid();
      const cleanId = sanitizeDocId(loc.id, 'loc');
      const payload = {
        id: cleanId,
        name: loc.name.trim().slice(0, 120),
        code: loc.code.trim().slice(0, 32),
        category: loc.category.trim().slice(0, 60),
        floor: Number(loc.floor),
        description: (loc.description || '').trim().slice(0, 400),
        targetRoomId: loc.targetRoomId.trim().slice(0, 64),
        featured: Boolean(loc.featured),
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      };
      try {
        await setDoc(doc(db, 'locations', cleanId), payload);
        await refreshFirestoreData();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `locations/${cleanId}`);
      }
    },
    [refreshFirestoreData]
  );

  const deleteLocation = useCallback(
    async (locId: string) => {
      requireUid();
      try {
        await deleteDoc(doc(db, 'locations', locId));
        await refreshFirestoreData();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `locations/${locId}`);
      }
    },
    [refreshFirestoreData]
  );

  const saveAnnouncement = useCallback(async (ann: Announcement) => {
    const uid = requireUid();
    const cleanId = sanitizeDocId(ann.id, 'notice');
    const payload = {
      id: cleanId,
      title: ann.title.trim().slice(0, 140),
      body: ann.body.trim().slice(0, 1000),
      category: ann.category,
      priority: ann.priority,
      locationLabel: (ann.locationLabel || '').trim().slice(0, 120),
      targetRoomId: (ann.targetRoomId || '').trim().slice(0, 64),
      showOnSignage: Boolean(ann.showOnSignage),
      isSample: Boolean(ann.isSample),
      active: Boolean(ann.active),
      eventDate: (ann.eventDate || '').trim().slice(0, 60),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    };
    try {
      await setDoc(doc(db, 'announcements', cleanId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `announcements/${cleanId}`);
    }
  }, []);

  const deleteAnnouncement = useCallback(async (annId: string) => {
    requireUid();
    try {
      await deleteDoc(doc(db, 'announcements', annId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `announcements/${annId}`);
    }
  }, []);

  const updateAdminEmails = useCallback(async (emails: string[]) => {
    const uid = requireUid();
    const normalized = Array.from(
      new Set(
        emails
          .map((e) => e.trim().toLowerCase())
          .filter((e) => e.includes('@') && e.length <= 160)
      )
    ).slice(0, 50);

    if (!normalized.includes(BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase())) {
      normalized.unshift(BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase());
    }

    try {
      await setDoc(doc(db, 'adminConfig', 'allowlist'), {
        emails: normalized,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
      setAdminEmails(normalized);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'adminConfig/allowlist');
    }
  }, []);

  const value: CampusContextValue = {
    activeModule,
    setActiveModule,
    rooms,
    checkpoints,
    locations,
    announcements,
    recentRoomIds,
    recordRecentRoom,
    selectedFloor,
    setSelectedFloor,
    selectedRoomId,
    setSelectedRoomId,
    startNodeId,
    startLabel,
    activeCheckpoint,
    setStartNode,
    routePreference,
    setRoutePreference,
    activeRoute,
    isNavigating,
    currentStepIndex,
    setCurrentStepIndex,
    startNavigationToRoom,
    beginTurnByTurn,
    endNavigation,
    inspectRoomOnFloor,
    authReady,
    user,
    isAdmin,
    adminEmails,
    adminChecking,
    firestoreConnected,
    signInEmail,
    registerEmail,
    signInGoogle,
    logout,
    resendVerification,
    refreshUserStatus,
    saveRoomOverride,
    deleteRoomOverride,
    saveCheckpoint,
    deleteCheckpoint,
    saveLocation,
    deleteLocation,
    saveAnnouncement,
    deleteAnnouncement,
    updateAdminEmails,
    refreshFirestoreData,
  };

  return <CampusContext.Provider value={value}>{children}</CampusContext.Provider>;
}

export function useCampus() {
  const ctx = useContext(CampusContext);
  if (!ctx) throw new Error('useCampus must be used inside CampusProvider');
  return ctx;
}
