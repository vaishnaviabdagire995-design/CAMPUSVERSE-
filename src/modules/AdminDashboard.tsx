import React, { useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Download,
  Layers,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MonitorPlay,
  Plus,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { FLOOR_METADATA, getFloorLabel } from '../data/campusBlueprint';
import { CAMPUS_GRAPH } from '../data/navigationGraph';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../lib/firebase';
import type {
  Announcement,
  AnnouncementCategory,
  CampusLocation,
  CampusRoom,
  FloorLevel,
  QrCheckpoint,
  RoomCategory,
  WingId,
} from '../types/campus';

type AdminTab = 'overview' | 'rooms' | 'checkpoints' | 'locations' | 'signage' | 'admins';

export function AdminDashboard() {
  const {
    authReady,
    user,
    isAdmin,
    adminChecking,
    adminEmails,
    rooms,
    checkpoints,
    locations,
    announcements,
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
  } = useCampus();

  // Auth form state
  const [authMode, setAuthMode] = useState<'signin' | 'register'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Dashboard state
  const [tab, setTab] = useState<AdminTab>('overview');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  // Rooms tab state
  const [roomFloorFilter, setRoomFloorFilter] = useState<FloorLevel>(0);
  const [editingRoom, setEditingRoom] = useState<Partial<CampusRoom> | null>(null);

  // Checkpoints tab state
  const [editingCp, setEditingCp] = useState<QrCheckpoint | null>(null);
  const [qrDownloadData, setQrDownloadData] = useState<{ id: string; url: string } | null>(null);

  // Locations tab state
  const [editingLoc, setEditingLoc] = useState<CampusLocation | null>(null);

  // Signage / Announcements tab state
  const [editingAnn, setEditingAnn] = useState<Announcement | null>(null);

  // Admin emails tab state
  const [newAdminEmail, setNewAdminEmail] = useState('');

  const floorNodes = useMemo(() => Object.values(CAMPUS_GRAPH.nodes), []);

  const clearFeedback = () => {
    setStatusMsg('');
    setErrorMsg('');
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    setAuthBusy(true);
    try {
      if (authMode === 'signin') {
        await signInEmail(email, password);
      } else {
        await registerEmail(email, password);
        setAuthNotice(
          'Account created. A verification link has been sent to your email address.'
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('operation-not-allowed')) {
        setAuthError(
          'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method). Enable it there or use Google Sign-In below.'
        );
      } else {
        setAuthError(msg);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      await signInGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : String(err));
    } finally {
      setAuthBusy(false);
    }
  };

  // 1. Auth loading gate
  if (!authReady || adminChecking) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-[#C5C6D0] rounded-xl p-8 flex flex-col items-center gap-3">
          <RefreshCw className="w-6 h-6 text-[#2563EB] animate-spin" />
          <p className="text-sm text-[#45464F]">Verifying administrator session...</p>
        </div>
      </div>
    );
  }

  // 2. Unauthenticated Login Gate
  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-10">
        <div className="bg-white border border-[#C5C6D0] rounded-xl p-6 flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#0B1D46] text-white flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-[#0B1D46]">
                CAMPUSVERSE Admin Sign-In
              </h1>
              <p className="text-xs text-[#45464F]">
                Restricted to authorized college administrators
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 bg-[#F2F4F6] rounded-lg">
            <button
              type="button"
              onClick={() => {
                setAuthMode('signin');
                setAuthError('');
              }}
              className={`min-h-[38px] rounded-md text-xs font-medium transition-colors ${
                authMode === 'signin' ? 'bg-white text-[#0B1D46] shadow-xs' : 'text-[#45464F]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setAuthError('');
              }}
              className={`min-h-[38px] rounded-md text-xs font-medium transition-colors ${
                authMode === 'register' ? 'bg-white text-[#0B1D46] shadow-xs' : 'text-[#45464F]'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="flex flex-col gap-3">
            <div>
              <label htmlFor="admin-email" className="text-xs font-medium text-[#45464F]">
                Administrator Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@vppcoe.ac.in"
                className="mt-1 w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#C5C6D0] text-sm"
              />
            </div>

            <div>
              <label htmlFor="admin-pass" className="text-xs font-medium text-[#45464F]">
                Password
              </label>
              <input
                id="admin-pass"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="mt-1 w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#C5C6D0] text-sm"
              />
            </div>

            {authError && (
              <div className="bg-[#FFDAD6] border border-[#BA1A1A] text-[#93000A] rounded-lg p-3 text-xs">
                {authError}
              </div>
            )}
            {authNotice && (
              <div className="bg-[#DCFCE7] border border-[#15803D] text-[#14532D] rounded-lg p-3 text-xs">
                {authNotice}
              </div>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="min-h-[46px] w-full rounded-lg bg-[#2563EB] text-white text-sm font-medium hover:bg-[#0051D5] disabled:opacity-50"
            >
              {authBusy
                ? 'Please wait...'
                : authMode === 'signin'
                ? 'Sign In with Email'
                : 'Register & Send Verification'}
            </button>
          </form>

          <div className="relative flex items-center justify-center">
            <div className="border-t border-[#ECEEF0] w-full" />
            <span className="bg-white px-3 text-xs text-[#45464F]">or</span>
            <div className="border-t border-[#ECEEF0] w-full" />
          </div>

          <button
            type="button"
            disabled={authBusy}
            onClick={handleGoogleSignIn}
            className="min-h-[46px] w-full rounded-lg border border-[#C5C6D0] bg-white text-[#0B1D46] text-sm font-medium hover:bg-[#F2F4F6] inline-flex items-center justify-center gap-2"
          >
            <ShieldCheck className="w-4 h-4 text-[#2563EB]" />
            <span>Sign In with Google</span>
          </button>
        </div>
      </div>
    );
  }

  // 3. Signed in but Email Unverified
  if (!user.emailVerified) {
    return (
      <div className="max-w-md mx-auto px-4 py-10">
        <div className="bg-white border border-[#C5C6D0] rounded-xl p-6 flex flex-col gap-4">
          <div className="flex items-center gap-3 text-[#B45309]">
            <Mail className="w-6 h-6 shrink-0" />
            <h1 className="font-display text-lg font-bold text-[#0B1D46]">
              Verify Your Email Address
            </h1>
          </div>
          <p className="text-sm text-[#45464F]">
            Signed in as <strong>{user.email}</strong>. For security, Firestore administrator permissions require a verified email address. Please click the verification link in your inbox, then refresh your status.
          </p>
          {authNotice && (
            <div className="bg-[#DCFCE7] text-[#14532D] rounded-lg p-3 text-xs">{authNotice}</div>
          )}
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={refreshUserStatus}
              className="min-h-[44px] rounded-lg bg-[#2563EB] text-white text-sm font-medium hover:bg-[#0051D5]"
            >
              I Verified — Refresh Status
            </button>
            <button
              type="button"
              onClick={async () => {
                await resendVerification();
                setAuthNotice('Verification email sent again.');
              }}
              className="min-h-[44px] rounded-lg border border-[#C5C6D0] text-[#0B1D46] text-sm font-medium hover:bg-[#F2F4F6]"
            >
              Resend Verification Email
            </button>
            <button
              type="button"
              onClick={logout}
              className="min-h-[44px] rounded-lg text-xs font-medium text-[#BA1A1A] hover:underline"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 4. Verified user NOT on Admin Allowlist
  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-10">
        <div className="bg-white border border-[#C5C6D0] rounded-xl p-6 flex flex-col gap-4">
          <div className="flex items-center gap-3 text-[#BA1A1A]">
            <AlertTriangle className="w-6 h-6 shrink-0" />
            <h1 className="font-display text-lg font-bold text-[#0B1D46]">
              Administrator Access Denied
            </h1>
          </div>
          <p className="text-sm text-[#45464F]">
            The signed-in account (<strong>{user.email}</strong>) is not listed in the CAMPUSVERSE Firestore administrator allowlist.
          </p>
          <p className="text-xs text-[#45464F]">
            Ask the primary administrator ({BOOTSTRAPPED_ADMIN_EMAIL}) to add your email in the Admin Access tab.
          </p>
          <button
            type="button"
            onClick={logout}
            className="min-h-[44px] px-4 py-2 rounded-lg bg-[#0B1D46] text-white text-sm font-medium hover:bg-[#2563EB] inline-flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    );
  }

  // Helper wrappers for mutations
  const runSave = async (fn: () => Promise<void>, successText: string) => {
    clearFeedback();
    setSaving(true);
    try {
      await fn();
      setStatusMsg(successText);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const generatePrintableQr = async (cp: QrCheckpoint) => {
    try {
      const url = await QRCode.toDataURL(cp.code, {
        width: 360,
        margin: 2,
        color: { dark: '#0B1D46', light: '#FFFFFF' },
      });
      setQrDownloadData({ id: cp.id, url });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 flex flex-col gap-6">
      {/* Admin Header */}
      <div className="bg-white border border-[#C5C6D0] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#0B1D46] text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 text-[#89CEFF]" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-[#0B1D46]">
              CAMPUSVERSE Admin Console
            </h1>
            <p className="text-xs text-[#45464F]">
              Signed in as <strong>{user.email}</strong> · Firestore{' '}
              {firestoreConnected ? 'Connected' : 'Check Connection'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="min-h-[42px] px-4 py-2 rounded-lg border border-[#C5C6D0] text-sm font-medium text-[#0B1D46] hover:bg-[#F2F4F6] inline-flex items-center gap-2 self-start md:self-auto"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'overview', label: 'Overview', icon: Building2 },
            { id: 'rooms', label: 'Floors & Rooms', icon: Layers },
            { id: 'checkpoints', label: 'QR Checkpoints', icon: QrCode },
            { id: 'locations', label: 'Campus Locations', icon: MapPin },
            { id: 'signage', label: 'Signage & Notices', icon: MonitorPlay },
            { id: 'admins', label: 'Admin Access', icon: Users },
          ] as { id: AdminTab; label: string; icon: typeof Building2 }[]
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                clearFeedback();
              }}
              className={`min-h-[42px] px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                active
                  ? 'bg-[#0B1D46] text-white'
                  : 'bg-white border border-[#C5C6D0] text-[#45464F] hover:text-[#0B1D46]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {statusMsg && (
        <div className="bg-[#DCFCE7] border border-[#15803D] text-[#14532D] rounded-xl p-3.5 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-[#FFDAD6] border border-[#BA1A1A] text-[#93000A] rounded-xl p-3.5 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* TAB: OVERVIEW */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#C5C6D0] rounded-xl p-5">
            <span className="text-xs text-[#45464F]">Architectural Floors</span>
            <p className="font-mono-code text-2xl font-bold text-[#0B1D46] mt-1 tabular-nums">
              7
            </p>
            <p className="text-xs text-[#45464F] mt-1">Ground through Sixth Floor</p>
          </div>
          <div className="bg-white border border-[#C5C6D0] rounded-xl p-5">
            <span className="text-xs text-[#45464F]">Directory Rooms</span>
            <p className="font-mono-code text-2xl font-bold text-[#0B1D46] mt-1 tabular-nums">
              {rooms.length}
            </p>
            <p className="text-xs text-[#45464F] mt-1">AICTE plan + Firestore updates</p>
          </div>
          <div className="bg-white border border-[#C5C6D0] rounded-xl p-5">
            <span className="text-xs text-[#45464F]">QR Checkpoints</span>
            <p className="font-mono-code text-2xl font-bold text-[#2563EB] mt-1 tabular-nums">
              {checkpoints.filter((c) => c.active).length}
            </p>
            <p className="text-xs text-[#45464F] mt-1">Active physical waypoints</p>
          </div>
          <div className="bg-white border border-[#C5C6D0] rounded-xl p-5">
            <span className="text-xs text-[#45464F]">Digital Signage Items</span>
            <p className="font-mono-code text-2xl font-bold text-[#0B1D46] mt-1 tabular-nums">
              {announcements.filter((a) => a.active && a.showOnSignage).length}
            </p>
            <p className="text-xs text-[#45464F] mt-1">Live notices &amp; events</p>
          </div>
        </div>
      )}

      {/* TAB: FLOORS & ROOMS */}
      {tab === 'rooms' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-[#C5C6D0] rounded-xl p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1">
                {FLOOR_METADATA.map((f) => (
                  <button
                    key={f.floor}
                    type="button"
                    onClick={() => setRoomFloorFilter(f.floor)}
                    className={`min-h-[36px] px-2.5 py-1 rounded-md text-xs font-medium ${
                      roomFloorFilter === f.floor
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-[#F2F4F6] text-[#45464F]'
                    }`}
                  >
                    {f.shortLabel}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  setEditingRoom({
                    id: `rm-${roomFloorFilter}99`,
                    roomNumber: `${roomFloorFilter}99`,
                    name: '',
                    floor: roomFloorFilter,
                    wing: 'A',
                    category: 'classroom',
                    department: '',
                    areaSqm: 60,
                    description: '',
                    timings: '8:30 AM – 5:30 PM',
                    isAccessible: true,
                    graphNodeId: `f${roomFloorFilter}-a-mid`,
                  })
                }
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0B1D46] text-white text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Room</span>
              </button>
            </div>

            <div className="divide-y divide-[#ECEEF0] border border-[#ECEEF0] rounded-lg max-h-[480px] overflow-y-auto">
              {rooms
                .filter((r) => r.floor === roomFloorFilter)
                .map((r) => (
                  <div
                    key={r.id}
                    className="p-3.5 flex items-center justify-between gap-3 hover:bg-[#F7F9FB]"
                  >
                    <div className="min-w-0">
                      <span className="font-mono-code text-xs font-bold text-[#2563EB]">
                        {r.roomNumber} · Wing {r.wing}
                      </span>
                      <p className="font-display text-sm font-bold text-[#0B1D46] truncate">
                        {r.name}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingRoom(r)}
                        className="px-3 py-1.5 rounded-md border border-[#C5C6D0] text-xs font-medium text-[#0B1D46] hover:bg-[#F2F4F6]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runSave(
                            () => deleteRoomOverride(r.id),
                            `Removed custom Firestore entry for ${r.roomNumber}.`
                          )
                        }
                        aria-label={`Reset or delete ${r.roomNumber}`}
                        className="p-1.5 rounded-md text-[#BA1A1A] hover:bg-[#FFDAD6]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-[#C5C6D0] rounded-xl p-5">
            {editingRoom ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runSave(
                    () =>
                      saveRoomOverride({
                        id: editingRoom.id || `rm-${Date.now()}`,
                        roomNumber: editingRoom.roomNumber || '000',
                        name: editingRoom.name || 'Room',
                        floor: (editingRoom.floor ?? 0) as FloorLevel,
                        wing: (editingRoom.wing || 'A') as WingId,
                        category: (editingRoom.category || 'classroom') as RoomCategory,
                        department: editingRoom.department || '',
                        areaSqm: Number(editingRoom.areaSqm || 0),
                        description: editingRoom.description || '',
                        timings: editingRoom.timings || '',
                        isAccessible: editingRoom.isAccessible ?? true,
                        graphNodeId: editingRoom.graphNodeId || `f${editingRoom.floor ?? 0}-central`,
                      }),
                    `Saved room ${editingRoom.roomNumber} to Firestore.`
                  );
                }}
                className="flex flex-col gap-3"
              >
                <h2 className="font-display text-base font-bold text-[#0B1D46]">
                  Edit Room Details
                </h2>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-[#45464F]">Room No.</label>
                    <input
                      required
                      value={editingRoom.roomNumber || ''}
                      onChange={(e) =>
                        setEditingRoom({ ...editingRoom, roomNumber: e.target.value })
                      }
                      className="mt-1 w-full px-3 py-2 rounded-lg border border-[#C5C6D0] text-sm font-mono-code"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-[#45464F]">Floor</label>
                    <select
                      value={editingRoom.floor ?? 0}
                      onChange={(e) =>
                        setEditingRoom({
                          ...editingRoom,
                          floor: Number(e.target.value) as FloorLevel,
                        })
                      }
                      className="mt-1 w-full px-3 py-2 rounded-lg border border-[#C5C6D0] text-sm"
                    >
                      {FLOOR_METADATA.map((f) => (
                        <option key={f.floor} value={f.floor}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-xs text-[#45464F]">Room Name</label>
                  <input
                    required
                    value={editingRoom.name || ''}
                    onChange={(e) => setEditingRoom({ ...editingRoom, name: e.target.value })}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-[#C5C6D0] text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-[#45464F]">Wing</label>
                    <select
                      value={editingRoom.wing || 'A'}
                      onChange={(e) =>
                        setEditingRoom({ ...editingRoom, wing: e.target.value as WingId })
                      }
                      className="mt-1 w-full px-3 py-2 rounded-lg border border-[#C5C6D0] text-sm"
                    >
                      <option value="A">Wing A</option>
                      <option value="B">Wing B</option>
                      <option value="Central">Central Core</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-[#45464F]">Category</label>
                    <select
                      value={editingRoom.category || 'classroom'}
                      onChange={(e) =>
                        setEditingRoom({
                          ...editingRoom,
                          category: e.target.value as RoomCategory,
                        })
                      }
                      className="mt-1 w-full px-3 py-2 rounded-lg border border-[#C5C6D0] text-sm"
                    >
                      <option value="classroom">Classroom</option>
                      <option value="lab">Laboratory</option>
                      <option value="office">Office</option>
                      <option value="library">Library</option>
                      <option value="hall">Seminar / Hall</option>
                      <option value="studio">Visual Arts Studio</option>
                      <option value="amenity">Amenity</option>
                      <option value="utility">Utility</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-xs text-[#45464F]">Department / Sub-unit</label>
                  <input
                    value={editingRoom.department || ''}
                    onChange={(e) =>
                      setEditingRoom({ ...editingRoom, department: e.target.value })
                    }
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-[#C5C6D0] text-sm"
                  />
                </div>

                <div>
                  <label className="text-xs text-[#45464F]">Description</label>
                  <textarea
                    rows={3}
                    value={editingRoom.description || ''}
                    onChange={(e) =>
                      setEditingRoom({ ...editingRoom, description: e.target.value })
                    }
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-[#C5C6D0] text-sm"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs text-[#0B1D46]">
                  <input
                    type="checkbox"
                    checked={editingRoom.isAccessible ?? true}
                    onChange={(e) =>
                      setEditingRoom({ ...editingRoom, isAccessible: e.target.checked })
                    }
                  />
                  Step-free / Lift Accessible
                </label>

                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 min-h-[42px] rounded-lg bg-[#2563EB] text-white text-xs font-medium hover:bg-[#0051D5] disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save to Firestore'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingRoom(null)}
                    className="min-h-[42px] px-4 rounded-lg border border-[#C5C6D0] text-xs font-medium"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <p className="text-sm text-[#45464F]">
                Select any room from the list to edit its metadata, or click &ldquo;Add Room&rdquo; to publish a new space.
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB: QR CHECKPOINTS */}
      {tab === 'checkpoints' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-[#C5C6D0] rounded-xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0B1D46]">
                Campus QR Checkpoints
              </h2>
              <button
                type="button"
                onClick={() =>
                  setEditingCp({
                    id: `QR-CP-${checkpoints.length + 1}`,
                    code: `CAMPUSVERSE:QR-CP-${checkpoints.length + 1}`,
                    label: '',
                    floor: 0,
                    wing: 'Central',
                    nodeId: 'f0-central',
                    description: '',
                    active: true,
                  })
                }
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0B1D46] text-white text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Checkpoint</span>
              </button>
            </div>

            <div className="divide-y divide-[#ECEEF0] border border-[#ECEEF0] rounded-lg">
              {checkpoints.map((cp) => (
                <div
                  key={cp.id}
                  className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-code text-xs font-bold text-[#0284C7]">
                        {cp.id}
                      </span>
                      <span className="text-xs text-[#45464F]">
                        · {getFloorLabel(cp.floor)}
                      </span>
                    </div>
                    <p className="font-display text-sm font-bold text-[#0B1D46]">{cp.label}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => generatePrintableQr(cp)}
                      className="px-2.5 py-1.5 rounded-md bg-[#EFF6FF] text-[#2563EB] text-xs font-medium inline-flex items-center gap-1"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>QR PNG</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingCp(cp)}
                      className="px-2.5 py-1.5 rounded-md border border-[#C5C6D0] text-xs font-medium text-[#0B1D46]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        runSave(
                          () => deleteCheckpoint(cp.id),
                          `Deleted checkpoint ${cp.id}.`
                        )
                      }
                      className="p-1.5 rounded-md text-[#BA1A1A] hover:bg-[#FFDAD6]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-4">
            {qrDownloadData && (
              <div className="bg-white border border-[#C5C6D0] rounded-xl p-5 flex flex-col items-center gap-3 text-center">
                <span className="font-mono-code text-xs font-bold text-[#0B1D46]">
                  PRINTABLE QR PLAQUE: {qrDownloadData.id}
                </span>
                <img
                  src={qrDownloadData.url}
                  alt={`Printable QR for ${qrDownloadData.id}`}
                  className="w-48 h-48 border border-[#ECEEF0] rounded-lg"
                  referrerPolicy="no-referrer"
                />
                <a
                  href={qrDownloadData.url}
                  download={`${qrDownloadData.id}.png`}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-medium inline-flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>Download QR PNG</span>
                </a>
              </div>
            )}

            <div className="bg-white border border-[#C5C6D0] rounded-xl p-5">
              {editingCp ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runSave(
                      () => saveCheckpoint(editingCp),
                      `Saved QR checkpoint ${editingCp.id}.`
                    );
                  }}
                  className="flex flex-col gap-3"
                >
                  <h3 className="font-display text-base font-bold text-[#0B1D46]">
                    Edit QR Checkpoint
                  </h3>
                  <div>
                    <label className="text-xs text-[#45464F]">Checkpoint ID</label>
                    <input
                      required
                      value={editingCp.id}
                      onChange={(e) => setEditingCp({ ...editingCp, id: e.target.value })}
                      className="mt-1 w-full px-3 py-2 rounded-lg border border-[#C5C6D0] text-sm font-mono-code"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-[#45464F]">QR Payload String</label>
                    <input
                      required
                      value={editingCp.code}
                      onChange={(e) => setEditingCp({ ...editingCp, code: e.target.value })}
                      className="mt-1 w-full px-3 py-2 rounded-lg border border-[#C5C6D0] text-sm font-mono-code"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-[#45464F]">Label</label>
                    <input
                      required
                      value={editingCp.label}
                      onChange={(e) => setEditingCp({ ...editingCp, label: e.target.value })}
                      className="mt-1 w-full px-3 py-2 rounded-lg border border-[#C5C6D0] text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs text-[#45464F]">Floor</label>
                      <select
                        value={editingCp.floor}
                        onChange={(e) =>
                          setEditingCp({
                            ...editingCp,
                            floor: Number(e.target.value) as FloorLevel,
                          })
                        }
                        className="mt-1 w-full px-3 py-2 rounded-lg border border-[#C5C6D0] text-sm"
                      >
                        {FLOOR_METADATA.map((f) => (
                          <option key={f.floor} value={f.floor}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-[#45464F]">Graph Node</label>
                      <select
                        value={editingCp.nodeId}
                        onChange={(e) =>
                          setEditingCp({ ...editingCp, nodeId: e.target.value })
                        }
                        className="mt-1 w-full px-3 py-2 rounded-lg border border-[#C5C6D0] text-xs font-mono-code"
                      >
                        {floorNodes
                          .filter((n) => n.floor === editingCp.floor)
                          .map((n) => (
                            <option key={n.id} value={n.id}>
                              {n.id} ({n.label})
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-[#0B1D46]">
                    <input
                      type="checkbox"
                      checked={editingCp.active}
                      onChange={(e) =>
                        setEditingCp({ ...editingCp, active: e.target.checked })
                      }
                    />
                    Active Checkpoint
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={saving}
                      className="flex-1 min-h-[42px] rounded-lg bg-[#2563EB] text-white text-xs font-medium"
                    >
                      Save Checkpoint
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingCp(null)}
                      className="min-h-[42px] px-4 rounded-lg border border-[#C5C6D0] text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <p className="text-sm text-[#45464F]">
                  Select a checkpoint to edit or generate a printable QR plaque for physical wall mounting.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB: CAMPUS LOCATIONS */}
      {tab === 'locations' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-[#C5C6D0] rounded-xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0B1D46]">
                Featured Campus Locations
              </h2>
              <button
                type="button"
                onClick={() =>
                  setEditingLoc({
                    id: `loc-${Date.now()}`,
                    name: '',
                    code: '',
                    category: 'Campus Facility',
                    floor: 0,
                    description: '',
                    targetRoomId: rooms[0]?.id || 'rm-012',
                    featured: true,
                  })
                }
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0B1D46] text-white text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Location</span>
              </button>
            </div>
            <div className="divide-y divide-[#ECEEF0] border border-[#ECEEF0] rounded-lg">
              {locations.map((loc) => (
                <div key={loc.id} className="p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <span className="font-mono-code text-xs font-bold text-[#2563EB]">
                      {loc.code} · {getFloorLabel(loc.floor)}
                    </span>
                    <p className="font-display text-sm font-bold text-[#0B1D46]">{loc.name}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingLoc(loc)}
                      className="px-2.5 py-1.5 rounded-md border border-[#C5C6D0] text-xs font-medium"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        runSave(() => deleteLocation(loc.id), `Deleted location ${loc.name}.`)
                      }
                      className="p-1.5 rounded-md text-[#BA1A1A] hover:bg-[#FFDAD6]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-[#C5C6D0] rounded-xl p-5">
            {editingLoc ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runSave(
                    () => saveLocation(editingLoc),
                    `Saved campus location ${editingLoc.name}.`
                  );
                }}
                className="flex flex-col gap-3"
              >
                <h3 className="font-display text-base font-bold text-[#0B1D46]">
                  Edit Campus Location
                </h3>
                <input
                  required
                  placeholder="Location Name"
                  value={editingLoc.name}
                  onChange={(e) => setEditingLoc({ ...editingLoc, name: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-[#C5C6D0] text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    placeholder="Room Code (e.g. 113)"
                    value={editingLoc.code}
                    onChange={(e) => setEditingLoc({ ...editingLoc, code: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-[#C5C6D0] text-sm font-mono-code"
                  />
                  <select
                    value={editingLoc.floor}
                    onChange={(e) =>
                      setEditingLoc({
                        ...editingLoc,
                        floor: Number(e.target.value) as FloorLevel,
                      })
                    }
                    className="px-3 py-2 rounded-lg border border-[#C5C6D0] text-sm"
                  >
                    {FLOOR_METADATA.map((f) => (
                      <option key={f.floor} value={f.floor}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
                <select
                  value={editingLoc.targetRoomId}
                  onChange={(e) =>
                    setEditingLoc({ ...editingLoc, targetRoomId: e.target.value })
                  }
                  className="px-3 py-2 rounded-lg border border-[#C5C6D0] text-sm"
                >
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.roomNumber} — {r.name}
                    </option>
                  ))}
                </select>
                <textarea
                  rows={3}
                  placeholder="Short visitor description"
                  value={editingLoc.description}
                  onChange={(e) =>
                    setEditingLoc({ ...editingLoc, description: e.target.value })
                  }
                  className="px-3 py-2 rounded-lg border border-[#C5C6D0] text-sm"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 min-h-[42px] rounded-lg bg-[#2563EB] text-white text-xs font-medium"
                  >
                    Save Location
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingLoc(null)}
                    className="min-h-[42px] px-4 rounded-lg border border-[#C5C6D0] text-xs"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <p className="text-sm text-[#45464F]">
                Select a featured campus location to edit or click Add Location.
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB: SIGNAGE & ANNOUNCEMENTS */}
      {tab === 'signage' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-[#C5C6D0] rounded-xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0B1D46]">
                Announcements &amp; Digital Signage Feed
              </h2>
              <button
                type="button"
                onClick={() =>
                  setEditingAnn({
                    id: `notice-${Date.now()}`,
                    title: '',
                    body: '',
                    category: 'announcement',
                    priority: 'normal',
                    locationLabel: '',
                    targetRoomId: '',
                    showOnSignage: true,
                    isSample: false,
                    active: true,
                    eventDate: '',
                  })
                }
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0B1D46] text-white text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Publish Notice</span>
              </button>
            </div>
            <div className="divide-y divide-[#ECEEF0] border border-[#ECEEF0] rounded-lg">
              {announcements.map((a) => (
                <div key={a.id} className="p-3.5 flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-semibold uppercase text-[#2563EB]">
                      {a.category} · {a.priority}
                      {a.isSample ? ' · Sample' : ''}
                    </span>
                    <p className="font-display text-sm font-bold text-[#0B1D46]">{a.title}</p>
                    <p className="text-xs text-[#45464F] mt-0.5 line-clamp-2">{a.body}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditingAnn(a)}
                      className="px-2.5 py-1.5 rounded-md border border-[#C5C6D0] text-xs font-medium"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        runSave(
                          () => deleteAnnouncement(a.id),
                          `Removed announcement "${a.title}".`
                        )
                      }
                      className="p-1.5 rounded-md text-[#BA1A1A] hover:bg-[#FFDAD6]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-[#C5C6D0] rounded-xl p-5">
            {editingAnn ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runSave(
                    () => saveAnnouncement({ ...editingAnn, isSample: false }),
                    `Published notice "${editingAnn.title}" live to Firestore & Digital Signage.`
                  );
                }}
                className="flex flex-col gap-3"
              >
                <h3 className="font-display text-base font-bold text-[#0B1D46]">
                  Edit Notice / Signage Item
                </h3>
                <input
                  required
                  placeholder="Headline Title"
                  value={editingAnn.title}
                  onChange={(e) => setEditingAnn({ ...editingAnn, title: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-[#C5C6D0] text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={editingAnn.category}
                    onChange={(e) =>
                      setEditingAnn({
                        ...editingAnn,
                        category: e.target.value as AnnouncementCategory,
                      })
                    }
                    className="px-3 py-2 rounded-lg border border-[#C5C6D0] text-sm"
                  >
                    <option value="announcement">Announcement</option>
                    <option value="event">Upcoming Event</option>
                    <option value="department">Department Notice</option>
                    <option value="exam">Examination Notice</option>
                    <option value="emergency">Emergency Alert</option>
                    <option value="info">Important Info</option>
                  </select>
                  <select
                    value={editingAnn.priority}
                    onChange={(e) =>
                      setEditingAnn({
                        ...editingAnn,
                        priority: e.target.value as Announcement['priority'],
                      })
                    }
                    className="px-3 py-2 rounded-lg border border-[#C5C6D0] text-sm"
                  >
                    <option value="normal">Normal Priority</option>
                    <option value="high">High Priority</option>
                    <option value="urgent">Urgent Alert</option>
                  </select>
                </div>
                <input
                  placeholder="Date / Timing (e.g. Tomorrow · 10:00 AM)"
                  value={editingAnn.eventDate || ''}
                  onChange={(e) => setEditingAnn({ ...editingAnn, eventDate: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-[#C5C6D0] text-sm"
                />
                <input
                  placeholder="Location Label (e.g. Seminar Hall 216, 2nd Floor)"
                  value={editingAnn.locationLabel || ''}
                  onChange={(e) =>
                    setEditingAnn({ ...editingAnn, locationLabel: e.target.value })
                  }
                  className="px-3 py-2 rounded-lg border border-[#C5C6D0] text-sm"
                />
                <select
                  value={editingAnn.targetRoomId || ''}
                  onChange={(e) =>
                    setEditingAnn({ ...editingAnn, targetRoomId: e.target.value })
                  }
                  className="px-3 py-2 rounded-lg border border-[#C5C6D0] text-sm"
                >
                  <option value="">No linked navigation room</option>
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.roomNumber} — {r.name} ({getFloorLabel(r.floor)})
                    </option>
                  ))}
                </select>
                <textarea
                  required
                  rows={4}
                  placeholder="Announcement details..."
                  value={editingAnn.body}
                  onChange={(e) => setEditingAnn({ ...editingAnn, body: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-[#C5C6D0] text-sm"
                />
                <div className="flex flex-wrap gap-4 text-xs text-[#0B1D46]">
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={editingAnn.showOnSignage}
                      onChange={(e) =>
                        setEditingAnn({ ...editingAnn, showOnSignage: e.target.checked })
                      }
                    />
                    Show on Digital Signage
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={editingAnn.active}
                      onChange={(e) =>
                        setEditingAnn({ ...editingAnn, active: e.target.checked })
                      }
                    />
                    Active
                  </label>
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 min-h-[42px] rounded-lg bg-[#2563EB] text-white text-xs font-medium"
                  >
                    Publish Live
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingAnn(null)}
                    className="min-h-[42px] px-4 rounded-lg border border-[#C5C6D0] text-xs"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <p className="text-sm text-[#45464F]">
                Publish announcements, exam notices, and emergency alerts directly to the live Digital Signage screens and Dashboard.
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB: ADMIN ALLOWLIST */}
      {tab === 'admins' && (
        <div className="max-w-2xl bg-white border border-[#C5C6D0] rounded-xl p-6 flex flex-col gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B1D46]">
              Firestore Admin Email Allowlist
            </h2>
            <p className="text-xs text-[#45464F] mt-1">
              Stored securely in Firestore (<code className="font-mono-code">adminConfig/allowlist</code>). Only verified Firebase Auth accounts matching an email in this list can access or modify campus data.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const clean = newAdminEmail.trim().toLowerCase();
              if (!clean || !clean.includes('@')) return;
              runSave(
                () => updateAdminEmails([...adminEmails, clean]),
                `Added ${clean} to Firestore admin allowlist.`
              );
              setNewAdminEmail('');
            }}
            className="flex gap-2"
          >
            <input
              type="email"
              required
              value={newAdminEmail}
              onChange={(e) => setNewAdminEmail(e.target.value)}
              placeholder="faculty.admin@vppcoe.ac.in"
              className="flex-1 min-h-[44px] px-3 py-2 rounded-lg border border-[#C5C6D0] text-sm"
            />
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-medium hover:bg-[#0051D5]"
            >
              Add Admin
            </button>
          </form>

          <div className="divide-y divide-[#ECEEF0] border border-[#ECEEF0] rounded-lg">
            {adminEmails.map((em) => {
              const isPrimary =
                em.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
              return (
                <div key={em} className="p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-mono-code text-xs font-bold text-[#0B1D46]">{em}</p>
                    <p className="text-[11px] text-[#45464F]">
                      {isPrimary ? 'Primary Administrator (Protected)' : 'Authorized Admin'}
                    </p>
                  </div>
                  {!isPrimary && (
                    <button
                      type="button"
                      onClick={() =>
                        runSave(
                          () =>
                            updateAdminEmails(
                              adminEmails.filter((item) => item !== em)
                            ),
                          `Removed ${em} from admin allowlist.`
                        )
                      }
                      className="p-1.5 rounded-md text-[#BA1A1A] hover:bg-[#FFDAD6]"
                      aria-label={`Remove ${em}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
