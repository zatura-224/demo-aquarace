import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  secondaryAuth,
} from './firebase';
import {
  AdminSession,
  AgeCategory,
  Athlete,
  EventTemplate,
  Heat,
  HeatLane,
  OWNER_EMAIL,
  RaceNumber,
  Registration,
  RegItem,
  ROLE_CONFIG,
  StaffAccount,
  SwimEvent,
  ToastState,
  ViewType,
} from './types';
import {
  emailToKey,
  generateId,
  generateRegId,
  getSeedingLanes,
  parseSwimTime,
  timestampToMillis,
} from './utils/helpers';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AdminLayout, Modal, Navbar, NoActiveEventWarning, Toast } from './components/Layout';
import {
  AdminLoginView,
  HomeView,
  RegistrationSubmitData,
  RegisterView,
  UserPortalDashboardView,
  UserPortalLoginView,
} from './views/PublicViews';
import {
  AdminAccountsView,
  AdminCategoriesView,
  AdminCertificatesView,
  AdminDashboardView,
  AdminEventsView,
  AdminPaymentsView,
  AdminRacesView,
  AdminRegsView,
} from './views/AdminManagementViews';
import {
  AdminHeatsView,
  AdminResultsView,
  AdminStandingsView,
} from './views/AdminCompetitionViews';
import {
  AccountFormValues,
  AccountModalContent,
  CategoryModalContent,
  CopyFromEventModalContent,
  DeleteEventModalContent,
  EditRegModalContent,
  EventFormValues,
  EventModalContent,
  PaymentProofModalContent,
  RaceModalContent,
} from './views/AdminModals';

function AquaRaceApp() {
  const [authReady, setAuthReady] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [adminSession, setAdminSession] = useState<AdminSession | null>(null);

  const [activeView, setActiveView] = useState<ViewType>('home');
  const [viewPayload, setViewPayload] = useState<string | null>(null);
  const [activeEventId, setActiveEventId] = useState<string>(
    () => localStorage.getItem('aquarace_active_event') || ''
  );

  const [rundownStart, setRundownStart] = useState('08:00');
  const [rundownGap, setRundownGap] = useState(0);
  const [resultViewMode, setResultViewMode] = useState<'input' | 'book'>('input');

  // Public & catalog collections
  const [events, setEvents] = useState<SwimEvent[]>([]);
  const [eventTemplates, setEventTemplates] = useState<EventTemplate[]>([]);
  const [ageCategories, setAgeCategories] = useState<AgeCategory[]>([]);
  const [raceNumbers, setRaceNumbers] = useState<RaceNumber[]>([]);
  const [regItems, setRegItems] = useState<RegItem[]>([]);
  const [heats, setHeats] = useState<Heat[]>([]);
  const [heatLanes, setHeatLanes] = useState<HeatLane[]>([]);

  // Staff-scoped collections (loaded when signed in as owner/staff)
  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [staffAccounts, setStaffAccounts] = useState<StaffAccount[]>([]);

  // Public single-ticket lookup state (for E-Ticket portal when not signed in as staff)
  const [portalReg, setPortalReg] = useState<Registration | null>(null);
  const [portalAthlete, setPortalAthlete] = useState<Athlete | null>(null);

  const [toast, setToast] = useState<ToastState>({ visible: false, msg: '', type: 'info' });
  const toastTimerRef = useRef<number | null>(null);

  const [modalNode, setModalNode] = useState<React.ReactNode | null>(null);

  const showToast = useCallback(
    (msg: string, type: 'info' | 'success' | 'error' = 'info') => {
      setToast({ visible: true, msg, type });
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => {
        setToast((prev) => ({ ...prev, visible: false }));
      }, 3200);
    },
    []
  );

  const closeModal = useCallback(() => setModalNode(null), []);

  // =========================================================================
  // AUTH STATE & ROLE RESOLUTION
  // =========================================================================
  const resolveUserSession = useCallback(async (user: User | null) => {
    if (!user) {
      setAdminSession(null);
      return null;
    }

    const lowerEmail = (user.email || '').toLowerCase();
    if (lowerEmail && user.emailVerified && lowerEmail === OWNER_EMAIL) {
      const session: AdminSession = {
        role: 'owner',
        name: user.displayName || 'Pemilik WebApp',
        email: lowerEmail,
        eventId: '',
      };
      setAdminSession(session);
      return session;
    }

    // 1. Check UID-keyed staff account (Username & Password login)
    try {
      const uidSnap = await getDoc(doc(db, 'staffAccounts', user.uid));
      if (uidSnap.exists()) {
        const staff = uidSnap.data() as StaffAccount;
        const session: AdminSession = {
          role: staff.role,
          name: staff.name || staff.username || lowerEmail,
          email: staff.username || lowerEmail,
          eventId: staff.event_id,
        };
        setAdminSession(session);
        setActiveEventId(staff.event_id);
        localStorage.setItem('aquarace_active_event', staff.event_id);
        return session;
      }
    } catch (error) {
      console.error('UID staff role lookup error:', error);
    }

    // 2. Check verified Google email-keyed staff account
    if (lowerEmail && user.emailVerified) {
      try {
        const key = emailToKey(lowerEmail);
        const snap = await getDoc(doc(db, 'staffAccounts', key));
        if (snap.exists()) {
          const staff = snap.data() as StaffAccount;
          const session: AdminSession = {
            role: staff.role,
            name: staff.name || user.displayName || staff.email,
            email: lowerEmail,
            eventId: staff.event_id,
          };
          setAdminSession(session);
          setActiveEventId(staff.event_id);
          localStorage.setItem('aquarace_active_event', staff.event_id);
          return session;
        }
      } catch (error) {
        console.error('Staff role lookup error:', error);
      }
    }

    setAdminSession(null);
    return null;
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      await resolveUserSession(user);
      setAuthReady(true);
    });
    return unsub;
  }, [resolveUserSession]);

  // =========================================================================
  // REAL-TIME FIRESTORE LISTENERS (PUBLIC CATALOG)
  // =========================================================================
  useEffect(() => {
    const unsubs: (() => void)[] = [];

    const subscribePublic = <T,>(
      colName: string,
      maxDocs: number,
      setter: React.Dispatch<React.SetStateAction<T[]>>
    ) => {
      const q = query(collection(db, colName), limit(maxDocs));
      const u = onSnapshot(
        q,
        (snap) => {
          setter(snap.docs.map((d) => d.data() as T));
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, colName);
        }
      );
      unsubs.push(u);
    };

    subscribePublic<SwimEvent>('events', 100, setEvents);
    subscribePublic<EventTemplate>('eventTemplates', 200, setEventTemplates);
    subscribePublic<AgeCategory>('ageCategories', 500, setAgeCategories);
    subscribePublic<RaceNumber>('raceNumbers', 500, setRaceNumbers);
    subscribePublic<RegItem>('regItems', 2000, setRegItems);
    subscribePublic<Heat>('heats', 1000, setHeats);
    subscribePublic<HeatLane>('heatLanes', 4000, setHeatLanes);

    return () => {
      unsubs.forEach((u) => u());
    };
  }, []);

  // =========================================================================
  // REAL-TIME FIRESTORE LISTENERS (AUTHENTICATED STAFF / OWNER ONLY)
  // =========================================================================
  useEffect(() => {
    if (!authReady || !adminSession) {
      setAthletes([]);
      setRegistrations([]);
      setStaffAccounts([]);
      return;
    }

    const isOwner = adminSession.role === 'owner';
    const scopedEventId = adminSession.eventId;
    const unsubs: (() => void)[] = [];

    const athQuery = isOwner
      ? query(collection(db, 'athletes'), limit(1500))
      : query(collection(db, 'athletes'), where('event_id', '==', scopedEventId), limit(1500));

    unsubs.push(
      onSnapshot(
        athQuery,
        (snap) => setAthletes(snap.docs.map((d) => d.data() as Athlete)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'athletes')
      )
    );

    const regQuery = isOwner
      ? query(collection(db, 'registrations'), limit(1500))
      : query(
          collection(db, 'registrations'),
          where('event_id', '==', scopedEventId),
          limit(1500)
        );

    unsubs.push(
      onSnapshot(
        regQuery,
        (snap) => setRegistrations(snap.docs.map((d) => d.data() as Registration)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'registrations')
      )
    );

    if (isOwner || adminSession.role === 'event_admin') {
      const staffQuery = isOwner
        ? query(collection(db, 'staffAccounts'), limit(200))
        : query(
            collection(db, 'staffAccounts'),
            where('event_id', '==', scopedEventId),
            limit(200)
          );
      unsubs.push(
        onSnapshot(
          staffQuery,
          (snap) => setStaffAccounts(snap.docs.map((d) => d.data() as StaffAccount)),
          (err) => handleFirestoreError(err, OperationType.LIST, 'staffAccounts')
        )
      );
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, adminSession]);

  // Live single-doc listener for E-Ticket registration
  useEffect(() => {
    if (activeView !== 'userPortalDashboard' || !viewPayload) return;
    const regRef = doc(db, 'registrations', viewPayload);
    const unsub = onSnapshot(
      regRef,
      async (snap) => {
        if (!snap.exists()) return;
        const regData = snap.data() as Registration;
        setPortalReg(regData);
        try {
          const athSnap = await getDoc(doc(db, 'athletes', regData.atlet_id));
          if (athSnap.exists()) setPortalAthlete(athSnap.data() as Athlete);
        } catch (err) {
          console.error('Portal athlete fetch error:', err);
        }
      },
      (err) => {
        console.error('Portal registration listener error:', err);
      }
    );
    return unsub;
  }, [activeView, viewPayload]);

  // Keep activeEventId valid
  const sortedEvents = useMemo(
    () =>
      [...events].sort(
        (a, b) => timestampToMillis(a.createdAt) - timestampToMillis(b.createdAt)
      ),
    [events]
  );

  const effectiveActiveEventId = useMemo(() => {
    if (adminSession && adminSession.role !== 'owner' && adminSession.eventId) {
      return adminSession.eventId;
    }
    if (activeEventId && sortedEvents.some((e) => e.id === activeEventId)) {
      return activeEventId;
    }
    return sortedEvents[0]?.id || '';
  }, [adminSession, activeEventId, sortedEvents]);

  const activeEvent = useMemo(
    () => sortedEvents.find((e) => e.id === effectiveActiveEventId) || null,
    [sortedEvents, effectiveActiveEventId]
  );

  const isOwner = adminSession?.role === 'owner';
  const canManageEventSettings =
    adminSession?.role === 'owner' || adminSession?.role === 'event_admin';

  // Scoped event data helpers
  const evCats = useMemo(
    () => ageCategories.filter((c) => c.event_id === effectiveActiveEventId),
    [ageCategories, effectiveActiveEventId]
  );
  const evRaces = useMemo(
    () => raceNumbers.filter((r) => r.event_id === effectiveActiveEventId),
    [raceNumbers, effectiveActiveEventId]
  );
  const evRegs = useMemo(
    () => registrations.filter((r) => r.event_id === effectiveActiveEventId),
    [registrations, effectiveActiveEventId]
  );
  const evHeats = useMemo(
    () =>
      heats.filter(
        (h) =>
          h.event_id === effectiveActiveEventId && evRaces.some((r) => r.id === h.race_id)
      ),
    [heats, effectiveActiveEventId, evRaces]
  );
  const evHeatLanes = useMemo(() => {
    const heatIdSet = new Set(evHeats.map((h) => h.id));
    return heatLanes.filter(
      (hl) => hl.event_id === effectiveActiveEventId && heatIdSet.has(hl.heat_id)
    );
  }, [heatLanes, effectiveActiveEventId, evHeats]);

  const getRaceEnrolledCount = useCallback(
    (raceId: string) => {
      const race = raceNumbers.find((r) => r.id === raceId);
      if (!race) return 0;
      return regItems.filter((ri) => {
        if (ri.raceNumberId !== raceId || ri.event_id !== race.event_id) return false;
        if (adminSession) {
          const parentReg = registrations.find((reg) => reg.id === ri.regId);
          if (parentReg && parentReg.status_bayar === 'Ditolak') return false;
        }
        return true;
      }).length;
    },
    [raceNumbers, regItems, registrations, adminSession]
  );

  // =========================================================================
  // NAVIGATION
  // =========================================================================
  const navigate = useCallback(
    (view: ViewType, payload: string | null = null) => {
      let targetView = view;
      if (targetView.startsWith('admin') && targetView !== 'adminLogin') {
        if (!adminSession) {
          setActiveView('adminLogin');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        const roleInfo = ROLE_CONFIG[adminSession.role];
        if (!roleInfo.allowedViews.includes(targetView)) {
          targetView = roleInfo.defaultView;
        }
      }
      setActiveView(targetView);
      if (payload !== null) setViewPayload(payload);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [adminSession]
  );

  // =========================================================================
  // AUTH ACTIONS
  // =========================================================================
  const normalizeAuthEmail = (rawIdentifier: string): { cleanUsername: string; authEmail: string } => {
    const trimmed = rawIdentifier.trim().toLowerCase();
    if (trimmed.includes('@')) {
      return { cleanUsername: trimmed, authEmail: trimmed };
    }
    const clean = trimmed.replace(/[^a-z0-9._-]/g, '');
    return {
      cleanUsername: clean,
      authEmail: clean ? `${clean}@staff.aquarace.app` : '',
    };
  };

  const handlePasswordLogin = async (identifier: string, password: string) => {
    const { authEmail } = normalizeAuthEmail(identifier);
    if (!authEmail) {
      showToast('Format username atau email tidak valid.', 'error');
      return;
    }
    setLoginLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, authEmail, password);
      const session = await resolveUserSession(cred.user);
      if (!session) {
        await signOut(auth);
        showToast(
          'Akun ini belum memiliki akses panitia aktif. Hubungi Pemilik WebApp atau Admin Event.',
          'error'
        );
        return;
      }
      const roleInfo = ROLE_CONFIG[session.role];
      showToast(`Login berhasil sebagai ${roleInfo.label}!`, 'success');
      setActiveView(roleInfo.defaultView);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        showToast(
          'Login Email/Password belum diaktifkan di Firebase Console. Aktifkan provider Email/Password terlebih dahulu.',
          'error'
        );
      } else if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        showToast('Username/Email atau Kata Sandi salah.', 'error');
      } else if (code === 'auth/invalid-email') {
        showToast('Format username/email tidak valid.', 'error');
      } else if (code === 'auth/too-many-requests') {
        showToast('Terlalu banyak percobaan login. Silakan coba beberapa saat lagi.', 'error');
      } else {
        console.error('Password login error:', err);
        showToast('Gagal login dengan username & kata sandi.', 'error');
      }
    } finally {
      setLoginLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoginLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const session = await resolveUserSession(cred.user);
      if (!session) {
        await signOut(auth);
        showToast(
          'Akun Google Anda belum terdaftar sebagai panitia. Hubungi Pemilik WebApp untuk menambahkan email Anda di menu Kelola Akun.',
          'error'
        );
        return;
      }
      const roleInfo = ROLE_CONFIG[session.role];
      showToast(`Login berhasil sebagai ${roleInfo.label}!`, 'success');
      setActiveView(roleInfo.defaultView);
    } catch (err) {
      console.error('Google login error:', err);
      showToast('Login Google dibatalkan atau gagal.', 'error');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error(e);
    }
    setAdminSession(null);
    setActiveView('home');
    showToast('Anda telah keluar dari sesi panitia', 'info');
  };

  // =========================================================================
  // PUBLIC REGISTRATION & PORTAL ACTIONS
  // =========================================================================
  const handleSubmitRegistration = async (data: RegistrationSubmitData) => {
    const athId = generateId();
    const regId = generateRegId();
    const uniqueCode = Math.floor(Math.random() * 900) + 100;
    const finalTotalWithCode = data.subtotal + uniqueCode;

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'athletes', athId), {
        id: athId,
        event_id: data.eventId,
        nama: data.nama,
        gender: data.gender,
        tgl_lahir: data.dob,
        klub: data.club,
        createdAt: serverTimestamp(),
      });
      batch.set(doc(db, 'athletes', athId, 'private', 'contact'), {
        event_id: data.eventId,
        tempat_lahir: data.pob,
        pelatih: data.coach,
        ortu: data.parent,
        whatsapp: data.wa,
        email: data.email || '',
      });
      batch.set(doc(db, 'registrations', regId), {
        id: regId,
        nomor_registrasi: regId,
        atlet_id: athId,
        event_id: data.eventId,
        total_tagihan: finalTotalWithCode,
        status_bayar: 'Belum Bayar',
        bukti_bayar_url: null,
        createdAt: serverTimestamp(),
      });
      data.selectedRaces.forEach((sr) => {
        const itemId = generateId();
        batch.set(doc(db, 'regItems', itemId), {
          id: itemId,
          event_id: data.eventId,
          regId,
          raceNumberId: sr.raceId,
          seedTime: sr.seedTime || 'NT',
          relayMembers: sr.relayMembers.slice(0, 4),
        });
      });
      await batch.commit();
      showToast('Pendaftaran berhasil disimpan!', 'success');
      setViewPayload(regId);
      setActiveView('userPortalDashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      showToast('Gagal menyimpan pendaftaran. Periksa data dan coba lagi.', 'error');
      handleFirestoreError(error, OperationType.WRITE, 'registrations');
    }
  };

  const handleLookupRegistration = async (regNo: string) => {
    if (!/^REG-[A-Z0-9]+$/.test(regNo)) {
      showToast(
        'Format Nomor Registrasi tidak valid. Gunakan format seperti REG-AB12CD.',
        'error'
      );
      return;
    }
    try {
      const snap = await getDoc(doc(db, 'registrations', regNo));
      if (!snap.exists()) {
        showToast(
          'Nomor Registrasi tidak ditemukan. Periksa kembali Nomor Registrasi Anda (Contoh: REG-XXXXX).',
          'error'
        );
        return;
      }
      const regData = snap.data() as Registration;
      setPortalReg(regData);
      const athSnap = await getDoc(doc(db, 'athletes', regData.atlet_id));
      if (athSnap.exists()) setPortalAthlete(athSnap.data() as Athlete);
      setViewPayload(regData.id);
      setActiveView('userPortalDashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      showToast('Gagal mencari data pendaftaran.', 'error');
      handleFirestoreError(error, OperationType.GET, `registrations/${regNo}`);
    }
  };

  const handleUploadPayment = async (regId: string, compressedUrl: string) => {
    try {
      await updateDoc(doc(db, 'registrations', regId), {
        bukti_bayar_url: compressedUrl,
        status_bayar: 'Verifikasi',
      });
      showToast('Bukti transfer berhasil diunggah!', 'success');
    } catch (error) {
      showToast('Gagal mengunggah bukti transfer', 'error');
      handleFirestoreError(error, OperationType.UPDATE, `registrations/${regId}`);
    }
  };

  const handleDownloadCertificate = async (
    regId: string,
    raceId: string,
    certType: 'peserta' | 'juara_seri' | 'juara_umum'
  ) => {
    const reg =
      registrations.find((r) => r.id === regId) ||
      (portalReg?.id === regId ? portalReg : null);
    if (!reg) return;
    const ath =
      athletes.find((a) => a.id === reg.atlet_id) ||
      (portalAthlete?.id === reg.atlet_id ? portalAthlete : null);
    const ev = events.find((e) => e.id === reg.event_id);
    const rn = raceNumbers.find((r) => r.id === raceId);
    const cat = ageCategories.find((c) => c.id === rn?.catId);

    const eventHeats = heats.filter((h) => h.event_id === reg.event_id);
    const eventLanes = heatLanes.filter((l) => l.event_id === reg.event_id);
    const hl = eventLanes.find((l) => l.atlet_id === ath?.id && l.race_id === raceId);
    if (!hl || !rn || !ath || !ev) {
      showToast('Data hasil belum lengkap.', 'error');
      return;
    }
    const heat = eventHeats.find((h) => h.id === hl.heat_id);

    const tpl = eventTemplates.find((t) => t.event_id === ev.id && t.type === certType);
    const templateUrl = tpl?.imageUrl || '';
    if (!templateUrl) {
      showToast('Panitia belum mengunggah template piagam ini!', 'error');
      return;
    }

    const rHeats = eventHeats.filter((h) => h.race_id === raceId);
    const isPrelim = rn.system === 'Prelims & Finals';
    let targetLanes: HeatLane[] = [];
    if (isPrelim) {
      const finalH = rHeats.find((h) => h.round === 'Final');
      targetLanes = finalH
        ? eventLanes.filter((l) => l.heat_id === finalH.id)
        : eventLanes.filter((l) => l.race_id === raceId);
    } else {
      targetLanes = eventLanes.filter((l) => l.race_id === raceId);
    }
    const ranked = targetLanes
      .filter(
        (l) =>
          l.atlet_id &&
          (!l.status_hasil || l.status_hasil === 'Finish') &&
          parseSwimTime(l.waktu) < Infinity
      )
      .sort((a, b) => parseSwimTime(a.waktu) - parseSwimTime(b.waktu));
    const pos = ranked.findIndex((l) => l.id === hl.id) + 1;

    let titlePredikat = 'PESERTA PERLOMBAAN';
    if (certType === 'juara_umum') {
      if (pos === 1) titlePredikat = 'JUARA 1 (EMAS)';
      else if (pos === 2) titlePredikat = 'JUARA 2 (PERAK)';
      else if (pos === 3) titlePredikat = 'JUARA 3 (PERUNGGU)';
    } else if (certType === 'juara_seri') {
      titlePredikat = `JUARA 1 - ${
        heat?.heat_no === 'FINAL' ? 'FINAL' : `SERI ${heat?.heat_no || ''}`
      }`;
    }

    showToast('Memproses piagam resolusi tinggi...', 'info');
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 1130;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.onload = () => {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      ctx.textAlign = 'center';

      ctx.font = 'bold 30px Plus Jakarta Sans, sans-serif';
      ctx.fillStyle = '#ea580c';
      ctx.fillText(titlePredikat, 800, 480);

      ctx.font = '900 65px Plus Jakarta Sans, sans-serif';
      ctx.fillStyle = '#0c4a6e';
      ctx.fillText(ath.nama.toUpperCase(), 800, 560);

      ctx.font = 'bold 30px Plus Jakarta Sans, sans-serif';
      ctx.fillStyle = '#059669';
      ctx.fillText((ath.klub || '').toUpperCase(), 800, 620);

      ctx.font = 'bold 35px Plus Jakarta Sans, sans-serif';
      ctx.fillStyle = '#1e293b';
      const rcName = rn.isRelay
        ? rn.name.toUpperCase()
        : `${rn.distance}M ${rn.stroke.toUpperCase()}`;
      ctx.fillText(
        `${rcName} ${rn.gender.toUpperCase()} - ${(cat?.name || '').toUpperCase()}`,
        800,
        750
      );

      ctx.font = 'bold 32px monospace';
      ctx.fillStyle = '#0f172a';
      ctx.fillText(`WAKTU: ${hl.waktu}`, 800, 810);

      const link = document.createElement('a');
      link.download = `Piagam_${ath.nama.replace(/\s+/g, '_')}_${rcName.replace(/\s+/g, '_')}.jpg`;
      link.href = canvas.toDataURL('image/jpeg', 0.95);
      link.click();
      showToast('Piagam berhasil diunduh!', 'success');
    };
    img.onerror = () => showToast('Gagal memuat template gambar.', 'error');
    img.src = templateUrl;
  };

  // =========================================================================
  // ADMIN CRUD ACTIONS
  // =========================================================================
  const handleSaveEvent = async (values: EventFormValues, existingId?: string) => {
    const isNew = !existingId;
    const evId = existingId || generateId();
    try {
      if (isNew) {
        await setDoc(doc(db, 'events', evId), {
          id: evId,
          ...values,
          createdAt: serverTimestamp(),
        });
        setActiveEventId(evId);
        localStorage.setItem('aquarace_active_event', evId);
      } else {
        await updateDoc(doc(db, 'events', evId), { ...values });
      }
      showToast(isNew ? 'Event baru dibuat dan diaktifkan!' : 'Pengaturan Event disimpan!', 'success');
    } catch (error) {
      showToast('Gagal menyimpan event', 'error');
      handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `events/${evId}`);
    }
  };

  const handleDeleteEventCascade = async (evId: string) => {
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'events', evId));
      eventTemplates
        .filter((t) => t.event_id === evId)
        .forEach((t) => batch.delete(doc(db, 'eventTemplates', t.id)));
      ageCategories
        .filter((c) => c.event_id === evId)
        .forEach((c) => batch.delete(doc(db, 'ageCategories', c.id)));
      raceNumbers
        .filter((r) => r.event_id === evId)
        .forEach((r) => batch.delete(doc(db, 'raceNumbers', r.id)));
      registrations
        .filter((reg) => reg.event_id === evId)
        .forEach((reg) => batch.delete(doc(db, 'registrations', reg.id)));
      athletes
        .filter((ath) => ath.event_id === evId)
        .forEach((ath) => {
          batch.delete(doc(db, 'athletes', ath.id, 'private', 'contact'));
          batch.delete(doc(db, 'athletes', ath.id));
        });
      regItems
        .filter((ri) => ri.event_id === evId)
        .forEach((ri) => batch.delete(doc(db, 'regItems', ri.id)));
      heats
        .filter((h) => h.event_id === evId)
        .forEach((h) => batch.delete(doc(db, 'heats', h.id)));
      heatLanes
        .filter((l) => l.event_id === evId)
        .forEach((l) => batch.delete(doc(db, 'heatLanes', l.id)));
      staffAccounts
        .filter((s) => s.event_id === evId)
        .forEach((s) => batch.delete(doc(db, 'staffAccounts', s.id)));
      await batch.commit();

      if (activeEventId === evId) {
        setActiveEventId('');
        localStorage.removeItem('aquarace_active_event');
      }
      showToast('Event beserta seluruh perangkat lombanya berhasil dihapus', 'success');
    } catch (error) {
      showToast('Gagal menghapus event', 'error');
      handleFirestoreError(error, OperationType.DELETE, `events/${evId}`);
    }
  };

  const handleSaveCategory = async (
    values: { name: string; minAge: number; maxAge: number },
    existingId?: string
  ) => {
    const catId = existingId || generateId();
    try {
      if (existingId) {
        await updateDoc(doc(db, 'ageCategories', catId), values);
      } else {
        await setDoc(doc(db, 'ageCategories', catId), {
          id: catId,
          event_id: effectiveActiveEventId,
          ...values,
        });
      }
      showToast('Kategori Usia disimpan!', 'success');
    } catch (error) {
      showToast('Gagal menyimpan kategori usia', 'error');
      handleFirestoreError(error, OperationType.WRITE, `ageCategories/${catId}`);
    }
  };

  const handleDeleteCategory = async (catId: string) => {
    try {
      await deleteDoc(doc(db, 'ageCategories', catId));
      showToast('Data dihapus', 'success');
    } catch (error) {
      showToast('Gagal menghapus kategori', 'error');
      handleFirestoreError(error, OperationType.DELETE, `ageCategories/${catId}`);
    }
  };

  const handleSaveRace = async (
    values: Omit<RaceNumber, 'id' | 'event_id'>,
    existingId?: string
  ) => {
    const rId = existingId || generateId();
    try {
      if (existingId) {
        await updateDoc(doc(db, 'raceNumbers', rId), values);
      } else {
        await setDoc(doc(db, 'raceNumbers', rId), {
          id: rId,
          event_id: effectiveActiveEventId,
          ...values,
        });
      }
      showToast('Nomor Lomba disimpan!', 'success');
    } catch (error) {
      showToast('Gagal menyimpan nomor lomba', 'error');
      handleFirestoreError(error, OperationType.WRITE, `raceNumbers/${rId}`);
    }
  };

  const handleDeleteRace = async (raceId: string) => {
    try {
      await deleteDoc(doc(db, 'raceNumbers', raceId));
      showToast('Data dihapus', 'success');
    } catch (error) {
      showToast('Gagal menghapus nomor lomba', 'error');
      handleFirestoreError(error, OperationType.DELETE, `raceNumbers/${raceId}`);
    }
  };

  const handleCopyFromEvent = async (sourceEvId: string, mode: 'categories' | 'races') => {
    const sourceCats = ageCategories.filter((c) => c.event_id === sourceEvId);
    const sourceRaces = raceNumbers.filter((r) => r.event_id === sourceEvId);
    if (sourceCats.length === 0) {
      showToast('Event sumber tidak memiliki KU', 'error');
      return;
    }
    try {
      const batch = writeBatch(db);
      const catIdMap: Record<string, string> = {};
      sourceCats.forEach((c) => {
        const newCatId = generateId();
        catIdMap[c.id] = newCatId;
        batch.set(doc(db, 'ageCategories', newCatId), {
          id: newCatId,
          event_id: effectiveActiveEventId,
          name: c.name,
          minAge: c.minAge,
          maxAge: c.maxAge,
        });
      });
      if (mode === 'races') {
        sourceRaces.forEach((r) => {
          const newRaceId = generateId();
          batch.set(doc(db, 'raceNumbers', newRaceId), {
            id: newRaceId,
            event_id: effectiveActiveEventId,
            order: r.order,
            name: r.name,
            distance: r.distance,
            stroke: r.stroke,
            catId: catIdMap[r.catId] || Object.values(catIdMap)[0] || '',
            gender: r.gender,
            system: r.system || 'Timed Finals',
            price: r.price,
            quota: r.quota || 0,
            isRelay: Boolean(r.isRelay),
            status: 'Aktif',
          });
        });
      }
      await batch.commit();
      showToast('Berhasil menyalin data!', 'success');
    } catch (error) {
      showToast('Gagal menyalin data', 'error');
      handleFirestoreError(error, OperationType.WRITE, 'ageCategories');
    }
  };

  const handleSaveEditedReg = async (payload: {
    regId: string;
    athId: string;
    nama: string;
    klub: string;
    gender: 'Putra' | 'Putri';
    dob: string;
    selectedRaces: { raceId: string; seedTime: string; relayMembers: string[] }[];
    newTotalTagihan: number;
  }) => {
    const existingItems = regItems.filter((ri) => ri.regId === payload.regId);
    const selectedRaceIds = payload.selectedRaces.map((r) => r.raceId);
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'athletes', payload.athId), {
        nama: payload.nama,
        klub: payload.klub,
        gender: payload.gender,
        tgl_lahir: payload.dob,
      });
      batch.update(doc(db, 'registrations', payload.regId), {
        total_tagihan: payload.newTotalTagihan,
      });

      existingItems.forEach((ri) => {
        if (!selectedRaceIds.includes(ri.raceNumberId)) {
          batch.delete(doc(db, 'regItems', ri.id));
          const hl = evHeatLanes.find(
            (l) => l.atlet_id === payload.athId && l.race_id === ri.raceNumberId
          );
          if (hl) batch.delete(doc(db, 'heatLanes', hl.id));
        }
      });

      payload.selectedRaces.forEach((sr) => {
        const existingItem = existingItems.find((ri) => ri.raceNumberId === sr.raceId);
        if (existingItem) {
          batch.update(doc(db, 'regItems', existingItem.id), {
            seedTime: sr.seedTime,
            relayMembers: sr.relayMembers.slice(0, 4),
          });
          const hl = evHeatLanes.find(
            (l) => l.atlet_id === payload.athId && l.race_id === sr.raceId
          );
          if (hl) {
            batch.update(doc(db, 'heatLanes', hl.id), {
              seed_time: sr.seedTime,
              relay_members: sr.relayMembers.slice(0, 4),
            });
          }
        } else {
          const newItemId = generateId();
          batch.set(doc(db, 'regItems', newItemId), {
            id: newItemId,
            event_id: effectiveActiveEventId,
            regId: payload.regId,
            raceNumberId: sr.raceId,
            seedTime: sr.seedTime,
            relayMembers: sr.relayMembers.slice(0, 4),
          });
        }
      });

      await batch.commit();
      showToast('Data pendaftaran & tagihan berhasil diperbarui!', 'success');
    } catch (error) {
      showToast('Gagal menyimpan perubahan data', 'error');
      handleFirestoreError(error, OperationType.UPDATE, `registrations/${payload.regId}`);
    }
  };

  const handleDeleteReg = async (regId: string) => {
    const reg = registrations.find((r) => r.id === regId);
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'registrations', regId));
      if (reg) {
        regItems
          .filter((ri) => ri.regId === regId)
          .forEach((ri) => batch.delete(doc(db, 'regItems', ri.id)));
        heatLanes
          .filter((hl) => hl.atlet_id === reg.atlet_id && hl.event_id === reg.event_id)
          .forEach((hl) => batch.delete(doc(db, 'heatLanes', hl.id)));
        const otherRegs = registrations.filter(
          (r) => r.id !== regId && r.atlet_id === reg.atlet_id
        );
        if (otherRegs.length === 0) {
          batch.delete(doc(db, 'athletes', reg.atlet_id, 'private', 'contact'));
          batch.delete(doc(db, 'athletes', reg.atlet_id));
        }
      }
      await batch.commit();
      showToast('Data dihapus', 'success');
    } catch (error) {
      showToast('Gagal menghapus pendaftaran', 'error');
      handleFirestoreError(error, OperationType.DELETE, `registrations/${regId}`);
    }
  };

  const handleUpdatePaymentStatus = async (regId: string, status: 'Lunas' | 'Ditolak') => {
    try {
      await updateDoc(doc(db, 'registrations', regId), {
        status_bayar: status,
        verifiedAt: serverTimestamp(),
      });
      showToast(`Status pembayaran diubah menjadi ${status}`, 'success');
    } catch (error) {
      showToast('Gagal mengubah status pembayaran', 'error');
      handleFirestoreError(error, OperationType.UPDATE, `registrations/${regId}`);
    }
  };

  const handleSaveAccount = async (
    values: AccountFormValues,
    existingId?: string
  ): Promise<boolean> => {
    if (existingId) {
      try {
        await updateDoc(doc(db, 'staffAccounts', existingId), {
          name: values.name,
          role: values.role,
          event_id: values.event_id,
        });
        showToast('Akun disimpan!', 'success');
        return true;
      } catch (error) {
        showToast('Gagal menyimpan akun panitia', 'error');
        handleFirestoreError(error, OperationType.WRITE, `staffAccounts/${existingId}`);
        return false;
      }
    }

    if (values.authType === 'password') {
      const { cleanUsername, authEmail } = normalizeAuthEmail(values.username);
      if (!cleanUsername || !authEmail) {
        showToast('Username tidak valid. Gunakan huruf/angka tanpa spasi.', 'error');
        return false;
      }
      if (values.password.length < 6) {
        showToast('Kata sandi minimal 6 karakter.', 'error');
        return false;
      }

      let uid = '';
      try {
        const cred = await createUserWithEmailAndPassword(secondaryAuth, authEmail, values.password);
        uid = cred.user.uid;
        await signOut(secondaryAuth);
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code || '';
        if (code === 'auth/operation-not-allowed') {
          showToast(
            'Provider Email/Password belum diaktifkan di Firebase Console. Aktifkan terlebih dahulu di Authentication > Sign-in method.',
            'error'
          );
        } else if (code === 'auth/email-already-in-use') {
          showToast('Username tersebut sudah digunakan. Gunakan username lain.', 'error');
        } else if (code === 'auth/weak-password') {
          showToast('Kata sandi terlalu lemah (minimal 6 karakter).', 'error');
        } else if (code === 'auth/invalid-email') {
          showToast('Format username tidak valid.', 'error');
        } else {
          console.error('Create password staff auth error:', err);
          showToast('Gagal membuat kredensial login petugas.', 'error');
        }
        return false;
      }

      try {
        await setDoc(doc(db, 'staffAccounts', uid), {
          id: uid,
          name: values.name,
          email: authEmail,
          username: cleanUsername,
          authType: 'password',
          role: values.role,
          event_id: values.event_id,
          createdBy: adminSession?.email || 'owner',
          createdAt: serverTimestamp(),
        });
        showToast(`Akun "${cleanUsername}" berhasil dibuat!`, 'success');
        return true;
      } catch (error) {
        showToast('Gagal menyimpan profil akun ke database.', 'error');
        handleFirestoreError(error, OperationType.WRITE, `staffAccounts/${uid}`);
        return false;
      }
    }

    const accId = emailToKey(values.email);
    try {
      await setDoc(doc(db, 'staffAccounts', accId), {
        id: accId,
        name: values.name,
        email: values.email,
        username: values.email,
        authType: 'google',
        role: values.role,
        event_id: values.event_id,
        createdBy: adminSession?.email || 'owner',
        createdAt: serverTimestamp(),
      });
      showToast('Akun Google panitia disimpan!', 'success');
      return true;
    } catch (error) {
      showToast('Gagal menyimpan akun panitia', 'error');
      handleFirestoreError(error, OperationType.WRITE, `staffAccounts/${accId}`);
      return false;
    }
  };

  const handleDeleteAccount = async (accId: string) => {
    try {
      await deleteDoc(doc(db, 'staffAccounts', accId));
      showToast('Akun dihapus', 'success');
    } catch (error) {
      showToast('Gagal menghapus akun', 'error');
      handleFirestoreError(error, OperationType.DELETE, `staffAccounts/${accId}`);
    }
  };

  const handleSaveCertTemplates = async (
    evId: string,
    payload: { juara_umum: string; juara_seri: string; peserta: string }
  ) => {
    try {
      const batch = writeBatch(db);
      const types: ('juara_umum' | 'juara_seri' | 'peserta')[] = [
        'juara_umum',
        'juara_seri',
        'peserta',
      ];
      types.forEach((t) => {
        const docId = `${evId}_${t}`;
        if (payload[t]) {
          batch.set(doc(db, 'eventTemplates', docId), {
            id: docId,
            event_id: evId,
            type: t,
            imageUrl: payload[t],
            updatedAt: serverTimestamp(),
          });
        }
      });
      await batch.commit();
      showToast('Template piagam berhasil disimpan!', 'success');
    } catch (error) {
      showToast('Gagal menyimpan piagam', 'error');
      handleFirestoreError(error, OperationType.WRITE, 'eventTemplates');
    }
  };

  const handleBackupEventData = (evId: string) => {
    const ev = events.find((e) => e.id === evId);
    if (!ev) return;
    const backup = {
      event: ev,
      ageCategories: ageCategories.filter((c) => c.event_id === evId),
      raceNumbers: raceNumbers.filter((r) => r.event_id === evId),
      athletes: athletes.filter((a) => a.event_id === evId),
      registrations: registrations.filter((r) => r.event_id === evId),
      regItems: regItems.filter((ri) => ri.event_id === evId),
      heats: heats.filter((h) => h.event_id === evId),
      heatLanes: heatLanes.filter((l) => l.event_id === evId),
      staffAccounts: staffAccounts.filter((s) => s.event_id === evId),
    };
    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(backup, null, 2));
    const dl = document.createElement('a');
    dl.setAttribute('href', dataStr);
    dl.setAttribute(
      'download',
      `Backup_${ev.name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.json`
    );
    dl.click();
    showToast('Backup data berhasil diunduh!', 'success');
  };

  // =========================================================================
  // HEATS & RESULTS ACTIONS
  // =========================================================================
  const handleGenerateHeats = async () => {
    if (!canManageEventSettings || !activeEvent) {
      showToast('Hanya Admin Event atau Pemilik WebApp yang dapat men-generate ulang seri.', 'error');
      return;
    }
    const evId = activeEvent.id;
    showToast(`Menyusun seri untuk ${activeEvent.name}...`, 'info');
    try {
      const validRegs = evRegs.filter((r) => r.status_bayar === 'Lunas');
      const validRegIds = new Set(validRegs.map((r) => r.id));
      const items = regItems.filter((ri) => validRegIds.has(ri.regId));

      const grouped: Record<
        string,
        { ath: Athlete; seedTime: string; relayMembers: string[] }[]
      > = {};

      items.forEach((ri) => {
        const rn = evRaces.find((r) => r.id === ri.raceNumberId);
        if (!rn) return;
        const reg = validRegs.find((r) => r.id === ri.regId);
        const ath = athletes.find((a) => a.id === reg?.atlet_id);
        if (!ath) return;
        if (rn.gender !== 'Mix' && ath.gender !== rn.gender) return;
        if (!grouped[ri.raceNumberId]) grouped[ri.raceNumberId] = [];
        if (!grouped[ri.raceNumberId].some((e) => e.ath.id === ath.id)) {
          grouped[ri.raceNumberId].push({
            ath,
            seedTime: ri.seedTime || 'NT',
            relayMembers: ri.relayMembers || [],
          });
        }
      });

      const batch = writeBatch(db);
      evHeats.forEach((h) => batch.delete(doc(db, 'heats', h.id)));
      evHeatLanes.forEach((l) => batch.delete(doc(db, 'heatLanes', l.id)));

      const maxLanes = Number(activeEvent.lanes) || 8;
      const seedingPattern = getSeedingLanes(maxLanes);
      let countAssigned = 0;

      for (const rId of Object.keys(grouped)) {
        const rn = evRaces.find((r) => r.id === rId);
        const isPrelim = rn?.system === 'Prelims & Finals';
        const roundStr: 'Penyisihan' | 'Final' = isPrelim ? 'Penyisihan' : 'Final';

        const entries = grouped[rId];
        const totalAthletes = entries.length;
        if (totalAthletes === 0) continue;

        entries.sort((a, b) => parseSwimTime(a.seedTime) - parseSwimTime(b.seedTime));

        const totalHeats = Math.ceil(totalAthletes / maxLanes);
        const basePerHeat = Math.floor(totalAthletes / totalHeats);
        const remainder = totalAthletes % totalHeats;

        const heatCounts: number[] = [];
        for (let h = 1; h <= totalHeats; h++) {
          const isLargerHeat = h > totalHeats - remainder;
          heatCounts.push(basePerHeat + (isLargerHeat ? 1 : 0));
        }

        const heatAthletesList: (typeof entries)[] = new Array(totalHeats);
        let entryIdx = 0;
        for (let h = totalHeats - 1; h >= 0; h--) {
          const count = heatCounts[h];
          heatAthletesList[h] = entries.slice(entryIdx, entryIdx + count);
          entryIdx += count;
        }

        for (let hIdx = 0; hIdx < totalHeats; hIdx++) {
          const heatNo = hIdx + 1;
          const heatId = generateId();
          batch.set(doc(db, 'heats', heatId), {
            id: heatId,
            event_id: evId,
            race_id: rId,
            round: roundStr,
            heat_no: heatNo,
            createdAt: serverTimestamp(),
          });

          const heatEntries = heatAthletesList[hIdx];
          for (let laneNum = 1; laneNum <= maxLanes; laneNum++) {
            const patternIdx = seedingPattern.indexOf(laneNum);
            const assignedEntry =
              patternIdx !== -1 && patternIdx < heatEntries.length
                ? heatEntries[patternIdx]
                : null;
            if (assignedEntry) countAssigned++;

            const laneId = generateId();
            batch.set(doc(db, 'heatLanes', laneId), {
              id: laneId,
              event_id: evId,
              heat_id: heatId,
              race_id: rId,
              nomor_lintasan: laneNum,
              atlet_id: assignedEntry ? assignedEntry.ath.id : null,
              seed_time: assignedEntry ? assignedEntry.seedTime : '',
              relay_members: assignedEntry ? assignedEntry.relayMembers.slice(0, 4) : [],
              waktu: '',
              status_hasil: 'Finish',
            });
          }
        }
      }

      await batch.commit();
      showToast(
        countAssigned > 0
          ? `Seri disusun untuk ${countAssigned} atlet.`
          : 'Tidak ada peserta Lunas pada event ini.',
        countAssigned > 0 ? 'success' : 'error'
      );
    } catch (error) {
      showToast('Gagal menyusun seri', 'error');
      handleFirestoreError(error, OperationType.WRITE, 'heats');
    }
  };

  const handleGenerateFinalHeat = async (raceId: string, evId: string) => {
    if (!canManageEventSettings) {
      showToast('Hanya Admin Event atau Pemilik WebApp yang dapat menarik babak final.', 'error');
      return;
    }
    const ev = events.find((e) => e.id === evId) || activeEvent;
    const maxLanes = Number(ev?.lanes) || 8;
    const seedingPattern = getSeedingLanes(maxLanes);

    const prelimHeatIds = new Set(
      evHeats
        .filter((h) => h.race_id === raceId && h.round === 'Penyisihan')
        .map((h) => h.id)
    );
    const prelimLanes = evHeatLanes.filter(
      (l) =>
        prelimHeatIds.has(l.heat_id) &&
        l.atlet_id &&
        (!l.status_hasil || l.status_hasil === 'Finish') &&
        parseSwimTime(l.waktu) < Infinity
    );
    if (prelimLanes.length === 0) {
      showToast('Belum ada catatan waktu penyisihan yang sah!', 'error');
      return;
    }

    prelimLanes.sort((a, b) => parseSwimTime(a.waktu) - parseSwimTime(b.waktu));
    const finalists = prelimLanes.slice(0, maxLanes);

    try {
      const batch = writeBatch(db);
      const finalHeatId = generateId();
      batch.set(doc(db, 'heats', finalHeatId), {
        id: finalHeatId,
        event_id: evId,
        race_id: raceId,
        round: 'Final',
        heat_no: 'FINAL',
        createdAt: serverTimestamp(),
      });

      for (let laneNum = 1; laneNum <= maxLanes; laneNum++) {
        const patternIdx = seedingPattern.indexOf(laneNum);
        const finalist =
          patternIdx !== -1 && patternIdx < finalists.length ? finalists[patternIdx] : null;
        const laneId = generateId();
        batch.set(doc(db, 'heatLanes', laneId), {
          id: laneId,
          event_id: evId,
          heat_id: finalHeatId,
          race_id: raceId,
          nomor_lintasan: laneNum,
          atlet_id: finalist ? finalist.atlet_id : null,
          seed_time: finalist ? finalist.waktu : '',
          relay_members: finalist ? (finalist.relay_members || []).slice(0, 4) : [],
          waktu: '',
          status_hasil: 'Finish',
        });
      }
      await batch.commit();
      showToast(`Berhasil menarik Top ${finalists.length} ke Babak Final!`, 'success');
    } catch (error) {
      showToast('Gagal menarik final', 'error');
      handleFirestoreError(error, OperationType.WRITE, 'heats');
    }
  };

  const handleSaveTime = async (
    laneId: string,
    waktu: string,
    status: 'Finish' | 'DNS' | 'DNF' | 'DSQ'
  ) => {
    try {
      await updateDoc(doc(db, 'heatLanes', laneId), {
        waktu,
        status_hasil: status,
      });
      showToast('Waktu berhasil disimpan!', 'success');
    } catch (error) {
      showToast('Gagal menyimpan waktu', 'error');
      handleFirestoreError(error, OperationType.UPDATE, `heatLanes/${laneId}`);
    }
  };

  // =========================================================================
  // MODAL OPENERS
  // =========================================================================
  const openEventModal = (evId?: string) => {
    const ev = evId ? events.find((e) => e.id === evId) || null : null;
    setModalNode(
      <EventModalContent
        ev={ev}
        onClose={closeModal}
        onSave={handleSaveEvent}
        showToast={showToast}
      />
    );
  };

  const openCategoryModal = (cat?: AgeCategory) => {
    if (!activeEvent) {
      showToast('Pilih atau buat Event terlebih dahulu!', 'error');
      return;
    }
    setModalNode(
      <CategoryModalContent
        cat={cat || null}
        onClose={closeModal}
        onSave={handleSaveCategory}
      />
    );
  };

  const openRaceModal = (race?: RaceNumber) => {
    if (!activeEvent) {
      showToast('Pilih Event terlebih dahulu!', 'error');
      return;
    }
    if (evCats.length === 0) {
      navigate('adminCategories');
      showToast('Buat Kategori Usia (KU) terlebih dahulu!', 'error');
      return;
    }
    setModalNode(
      <RaceModalContent
        race={race || null}
        categories={evCats}
        nextOrder={evRaces.length + 101}
        onClose={closeModal}
        onSave={handleSaveRace}
      />
    );
  };

  const openEditRegModal = (reg: Registration) => {
    const ath = athletes.find((a) => a.id === reg.atlet_id);
    const ev = events.find((e) => e.id === reg.event_id) || activeEvent;
    if (!ath || !ev) return;
    setModalNode(
      <EditRegModalContent
        reg={reg}
        ath={ath}
        event={ev}
        eventCategories={ageCategories.filter((c) => c.event_id === ev.id)}
        eventRaces={raceNumbers.filter((r) => r.event_id === ev.id)}
        existingItems={regItems.filter((ri) => ri.regId === reg.id)}
        getRaceEnrolledCount={getRaceEnrolledCount}
        onClose={closeModal}
        onSave={handleSaveEditedReg}
        showToast={showToast}
      />
    );
  };

  const openAccountModal = (acc?: StaffAccount) => {
    if (sortedEvents.length === 0) {
      showToast('Buat Event terlebih dahulu!', 'error');
      return;
    }
    setModalNode(
      <AccountModalContent
        acc={acc || null}
        isOwner={isOwner}
        events={sortedEvents}
        activeEventId={effectiveActiveEventId}
        onClose={closeModal}
        onSave={handleSaveAccount}
      />
    );
  };

  const openCopyFromEventModal = (mode: 'categories' | 'races') => {
    const otherEvents = sortedEvents.filter((e) => e.id !== effectiveActiveEventId);
    setModalNode(
      <CopyFromEventModalContent
        mode={mode}
        otherEvents={otherEvents}
        ageCategories={ageCategories}
        onClose={closeModal}
        onCopy={handleCopyFromEvent}
      />
    );
  };

  const openPaymentProofModal = (reg: Registration) => {
    setModalNode(
      <PaymentProofModalContent
        reg={reg}
        onApprove={() => handleUpdatePaymentStatus(reg.id, 'Lunas')}
        onClose={closeModal}
      />
    );
  };

  const openDeleteEventModal = (ev: SwimEvent) => {
    setModalNode(
      <DeleteEventModalContent
        ev={ev}
        onConfirm={() => handleDeleteEventCascade(ev.id)}
        onClose={closeModal}
      />
    );
  };

  // =========================================================================
  // RENDER ACTIVE VIEW
  // =========================================================================
  if (!authReady) {
    return (
      <div className="flex-grow flex items-center justify-center min-h-screen">
        <div className="text-center p-8 bg-white rounded-3xl shadow-xl border border-sky-100">
          <div className="loader"></div>
          <p className="mt-4 text-sky-900 font-extrabold text-sm tracking-wide">
            Menyiapkan Arena AQUARACE...
          </p>
        </div>
      </div>
    );
  }

  const renderAdminContent = () => {
    if (!adminSession) {
      return (
        <>
          <Navbar adminSession={adminSession} onNavigate={navigate} />
          <AdminLoginView
            onPasswordLogin={handlePasswordLogin}
            onGoogleLogin={handleGoogleLogin}
            loading={loginLoading}
          />
        </>
      );
    }

    const wrap = (inner: React.ReactNode) => (
      <AdminLayout
        adminSession={adminSession}
        activeView={activeView}
        events={sortedEvents}
        activeEventId={effectiveActiveEventId}
        activeEvent={activeEvent}
        onNavigate={navigate}
        onChangeActiveEvent={(evId) => {
          setActiveEventId(evId);
          localStorage.setItem('aquarace_active_event', evId);
          const ev = events.find((e) => e.id === evId);
          if (ev) showToast(`Event aktif: ${ev.name}`, 'info');
        }}
        onOpenCreateFirstEvent={() => {
          navigate('adminEvents');
          setTimeout(() => openEventModal(), 100);
        }}
        onLogout={handleLogout}
      >
        {inner}
      </AdminLayout>
    );

    const noEvWarning = (
      <NoActiveEventWarning
        isOwner={isOwner}
        onCreateFirst={() => {
          navigate('adminEvents');
          setTimeout(() => openEventModal(), 100);
        }}
      />
    );

    switch (activeView) {
      case 'adminEvents':
        return wrap(
          <AdminEventsView
            events={sortedEvents}
            activeEventId={effectiveActiveEventId}
            ageCategories={ageCategories}
            raceNumbers={raceNumbers}
            registrations={registrations}
            onManageEvent={(evId) => {
              setActiveEventId(evId);
              localStorage.setItem('aquarace_active_event', evId);
              navigate('adminDashboard');
              const ev = events.find((e) => e.id === evId);
              if (ev) showToast(`Mengelola: ${ev.name}`, 'success');
            }}
            onOpenEventModal={openEventModal}
            onOpenDeleteEvent={openDeleteEventModal}
          />
        );
      case 'adminDashboard':
        return wrap(
          activeEvent ? (
            <AdminDashboardView
              event={activeEvent}
              evCats={evCats}
              evRaces={evRaces}
              evRegs={evRegs}
              evHeats={evHeats}
              athletes={athletes}
              canManageEventSettings={canManageEventSettings}
              onBackup={handleBackupEventData}
              onOpenEditEvent={openEventModal}
              onNavigate={navigate}
            />
          ) : (
            noEvWarning
          )
        );
      case 'adminCategories':
        return wrap(
          activeEvent ? (
            <AdminCategoriesView
              event={activeEvent}
              evCats={evCats}
              isOwner={isOwner}
              hasOtherEventsWithCats={sortedEvents.some(
                (e) =>
                  e.id !== activeEvent.id && ageCategories.some((c) => c.event_id === e.id)
              )}
              onOpenCopyModal={() => openCopyFromEventModal('categories')}
              onOpenCategoryModal={openCategoryModal}
              onDeleteCategory={handleDeleteCategory}
            />
          ) : (
            noEvWarning
          )
        );
      case 'adminRaces':
        return wrap(
          activeEvent ? (
            <AdminRacesView
              event={activeEvent}
              evRaces={evRaces}
              evCats={evCats}
              isOwner={isOwner}
              hasOtherEventsWithRaces={sortedEvents.some(
                (e) => e.id !== activeEvent.id && raceNumbers.some((r) => r.event_id === e.id)
              )}
              getRaceEnrolledCount={getRaceEnrolledCount}
              onOpenCopyModal={() => openCopyFromEventModal('races')}
              onOpenRaceModal={openRaceModal}
              onDeleteRace={handleDeleteRace}
            />
          ) : (
            noEvWarning
          )
        );
      case 'adminRegs':
        return wrap(
          activeEvent ? (
            <AdminRegsView
              event={activeEvent}
              evRegs={evRegs}
              evRaces={evRaces}
              athletes={athletes}
              regItems={regItems}
              canManageEventSettings={canManageEventSettings}
              onViewTicket={(regId) => {
                const reg = registrations.find((r) => r.id === regId) || null;
                if (reg) {
                  setPortalReg(reg);
                  setPortalAthlete(athletes.find((a) => a.id === reg.atlet_id) || null);
                }
                navigate('userPortalDashboard', regId);
              }}
              onOpenEditReg={openEditRegModal}
              onDeleteReg={handleDeleteReg}
              showToast={showToast}
            />
          ) : (
            noEvWarning
          )
        );
      case 'adminPayments':
        return wrap(
          activeEvent ? (
            <AdminPaymentsView
              event={activeEvent}
              evRegs={evRegs}
              athletes={athletes}
              canManageEventSettings={canManageEventSettings}
              onOpenEditEvent={openEventModal}
              onPreviewProof={openPaymentProofModal}
              onUpdateStatus={handleUpdatePaymentStatus}
            />
          ) : (
            noEvWarning
          )
        );
      case 'adminHeats':
        return wrap(
          activeEvent ? (
            <AdminHeatsView
              event={activeEvent}
              evHeats={evHeats}
              evHeatLanes={evHeatLanes}
              evRaces={evRaces}
              evCats={evCats}
              evRegs={evRegs}
              regItems={regItems}
              athletes={athletes}
              rundownStart={rundownStart}
              rundownGap={rundownGap}
              canManageEventSettings={canManageEventSettings}
              onChangeRundownStart={setRundownStart}
              onChangeRundownGap={setRundownGap}
              onGenerateHeats={handleGenerateHeats}
              showToast={showToast}
            />
          ) : (
            noEvWarning
          )
        );
      case 'adminResults':
        return wrap(
          activeEvent ? (
            <AdminResultsView
              event={activeEvent}
              evHeats={evHeats}
              evHeatLanes={evHeatLanes}
              evRaces={evRaces}
              evCats={evCats}
              athletes={athletes}
              rundownStart={rundownStart}
              rundownGap={rundownGap}
              resultViewMode={resultViewMode}
              canManageEventSettings={canManageEventSettings}
              onSetResultViewMode={setResultViewMode}
              onSaveTime={handleSaveTime}
              onGenerateFinalHeat={handleGenerateFinalHeat}
              showToast={showToast}
            />
          ) : (
            noEvWarning
          )
        );
      case 'adminStandings':
        return wrap(
          activeEvent ? (
            <AdminStandingsView
              event={activeEvent}
              evHeats={evHeats}
              evHeatLanes={evHeatLanes}
              evRaces={evRaces}
              evCats={evCats}
              athletes={athletes}
              showToast={showToast}
            />
          ) : (
            noEvWarning
          )
        );
      case 'adminAccounts':
        return wrap(
          !isOwner && !activeEvent ? (
            noEvWarning
          ) : (
            <AdminAccountsView
              isOwner={isOwner}
              canManageEventSettings={canManageEventSettings}
              accounts={
                isOwner
                  ? staffAccounts
                  : staffAccounts.filter((a) => a.event_id === effectiveActiveEventId)
              }
              events={sortedEvents}
              onOpenAccountModal={openAccountModal}
              onDeleteAccount={handleDeleteAccount}
            />
          )
        );
      case 'adminCertificates':
        return wrap(
          activeEvent ? (
            <AdminCertificatesView
              event={activeEvent}
              templates={eventTemplates}
              onSaveTemplates={handleSaveCertTemplates}
              showToast={showToast}
            />
          ) : (
            noEvWarning
          )
        );
      default:
        return null;
    }
  };

  const renderMain = () => {
    if (activeView.startsWith('admin') && activeView !== 'adminLogin') {
      return renderAdminContent();
    }

    if (activeView === 'adminLogin') {
      return (
        <>
          <Navbar adminSession={adminSession} onNavigate={navigate} />
          <AdminLoginView
            onPasswordLogin={handlePasswordLogin}
            onGoogleLogin={handleGoogleLogin}
            loading={loginLoading}
          />
        </>
      );
    }

    if (activeView === 'register') {
      const targetEv =
        events.find((e) => e.id === (viewPayload || effectiveActiveEventId)) || null;
      if (!targetEv) {
        return (
          <>
            <Navbar adminSession={adminSession} onNavigate={navigate} />
            <HomeView
              events={sortedEvents}
              ageCategories={ageCategories}
              raceNumbers={raceNumbers}
              onNavigate={navigate}
            />
          </>
        );
      }
      return (
        <>
          <Navbar adminSession={adminSession} onNavigate={navigate} />
          <RegisterView
            event={targetEv}
            ageCategories={ageCategories}
            raceNumbers={raceNumbers}
            getRaceEnrolledCount={getRaceEnrolledCount}
            onNavigate={navigate}
            onSubmitRegistration={handleSubmitRegistration}
            showToast={showToast}
          />
        </>
      );
    }

    if (activeView === 'userPortal') {
      return (
        <>
          <Navbar adminSession={adminSession} onNavigate={navigate} />
          <UserPortalLoginView onLookupRegistration={handleLookupRegistration} />
        </>
      );
    }

    if (activeView === 'userPortalDashboard') {
      const activeReg =
        registrations.find((r) => r.id === viewPayload) ||
        (portalReg?.id === viewPayload ? portalReg : null);
      if (!activeReg) {
        return (
          <>
            <Navbar adminSession={adminSession} onNavigate={navigate} />
            <UserPortalLoginView onLookupRegistration={handleLookupRegistration} />
          </>
        );
      }
      const activeAth =
        athletes.find((a) => a.id === activeReg.atlet_id) ||
        (portalAthlete?.id === activeReg.atlet_id ? portalAthlete : null);
      const regEv = events.find((e) => e.id === activeReg.event_id) || sortedEvents[0] || null;
      return (
        <>
          <Navbar adminSession={adminSession} onNavigate={navigate} />
          <UserPortalDashboardView
            registration={activeReg}
            athlete={activeAth}
            event={regEv}
            regItems={regItems}
            raceNumbers={raceNumbers}
            heats={heats}
            heatLanes={heatLanes}
            onUploadPayment={handleUploadPayment}
            onDownloadCertificate={handleDownloadCertificate}
            showToast={showToast}
          />
        </>
      );
    }

    return (
      <>
        <Navbar adminSession={adminSession} onNavigate={navigate} />
        <HomeView
          events={sortedEvents}
          ageCategories={ageCategories}
          raceNumbers={raceNumbers}
          onNavigate={navigate}
        />
      </>
    );
  };

  return (
    <div id="aquarace-root" className="flex-grow flex flex-col">
      <Toast toast={toast} />
      <Modal open={modalNode !== null} onClose={closeModal}>
        {modalNode}
      </Modal>
      <div id="app" className="flex-grow flex flex-col w-full min-h-screen">
        {renderMain()}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AquaRaceApp />
    </ErrorBoundary>
  );
}
