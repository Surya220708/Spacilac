import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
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
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import {
  WORKSPACE_ID,
  type ComplianceLog,
  type DcrReport,
  type Doctor,
  type ExpenseClaim,
  type FieldAlert,
  type FieldRep,
  type RcpaAudit,
  type RepStatus,
  type SampleBatch,
  type TourPlan,
  type UserProfile,
  type UserRole,
  type VoiceLanguage,
} from '../types';
import {
  SEED_ALERTS,
  SEED_COMPLIANCE_LOGS,
  SEED_DCRS,
  SEED_DOCTORS,
  SEED_EXPENSES,
  SEED_RCPA_AUDITS,
  SEED_REPS,
  SEED_SAMPLES,
  SEED_TOUR_PLANS,
} from '../data/seedData';
import { classifyDoctorChurnRisk, evaluateUcpmpSampleCap, makeSafeDocId } from '../utils/sfaLogic';

export interface ToastItem {
  id: string;
  title: string;
  tone: 'success' | 'warning' | 'error' | 'info';
}

interface AppContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isLiveDb: boolean;
  isDbSeeded: boolean;
  seeding: boolean;
  globalSearch: string;
  setGlobalSearch: (v: string) => void;
  activePortalRole: 'RM' | 'MR';
  setActivePortalRole: (r: 'RM' | 'MR') => void;
  signInWithGoogle: (role?: UserRole, hq?: string, division?: string) => Promise<boolean>;
  signOutUser: () => Promise<void>;
  seedDatabase: () => Promise<void>;
  toasts: ToastItem[];
  pushToast: (title: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;

  // Live collections
  reps: FieldRep[];
  doctors: Doctor[];
  dcrs: DcrReport[];
  complianceLogs: ComplianceLog[];
  tourPlans: TourPlan[];
  rcpaAudits: RcpaAudit[];
  sampleInventory: SampleBatch[];
  expenses: ExpenseClaim[];
  fieldAlerts: FieldAlert[];

  // Actions
  submitDcr: (input: {
    doctorId: string;
    brandsDetailed: string[];
    sampleBrand: string;
    samplesDispensed: number;
    transcript: string;
    language: VoiceLanguage;
    followUpNote: string;
    followUpDate: string;
    dwellMin: number;
  }) => Promise<{ ok: boolean; message: string }>;
  reviewDcr: (dcrId: string, status: 'Approved' | 'Query', note?: string) => Promise<void>;
  approveAllPendingDcrs: () => Promise<void>;
  addDoctor: (docInput: {
    name: string;
    specialty: string;
    clinic: string;
    city: string;
    hq: string;
    beat: string;
    category: Doctor['category'];
    focusBrand: string;
    lat?: number;
    lng?: number;
  }) => Promise<void>;
  scheduleJointVisit: (doctorId: string) => Promise<void>;
  logConsentShare: (doctorName: string, deckTitle: string) => Promise<void>;
  updateRepStatus: (repId: string, status: RepStatus, lat?: number, lng?: number) => Promise<void>;
  sendFieldAlert: (input: { title: string; message: string; targetHq: string; priority: 'Info' | 'Urgent' }) => Promise<void>;
  reviewTourPlan: (planId: string, status: TourPlan['status']) => Promise<void>;
  approveAllTourPlans: () => Promise<void>;
  requestTourDeviation: (input: {
    beat: string;
    dateRange: string;
    travelClass: TourPlan['travelClass'];
    distanceKm: number;
    notes: string;
  }) => Promise<void>;
  addRcpaAudit: (input: {
    chemistName: string;
    city: string;
    hq: string;
    beat: string;
    auditedBrands: string;
    spacilacShare: number;
    topCompetitor: string;
    competitorShare: number;
    invoiceNo: string;
    invoiceTotal: number;
    stockistName: string;
    verificationMethod: 'OCR Verified' | 'Manual Log';
  }) => Promise<void>;
  requestSampleRefill: (skuId: string) => Promise<void>;
  acknowledgeSampleDispatch: (skuId: string, addUnits: number) => Promise<void>;
  reviewExpense: (expenseId: string, status: ExpenseClaim['status']) => Promise<void>;
  approveAllExpenses: () => Promise<void>;
  logAuditExport: (label: string) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isDbSeeded, setIsDbSeeded] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [activePortalRole, setActivePortalRole] = useState<'RM' | 'MR'>('RM');
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Local state defaults to rich pan-India dataset; replaced live by Firestore when signed in & seeded
  const [reps, setReps] = useState<FieldRep[]>(SEED_REPS);
  const [doctors, setDoctors] = useState<Doctor[]>(SEED_DOCTORS);
  const [dcrs, setDcrs] = useState<DcrReport[]>(SEED_DCRS);
  const [complianceLogs, setComplianceLogs] = useState<ComplianceLog[]>(SEED_COMPLIANCE_LOGS);
  const [tourPlans, setTourPlans] = useState<TourPlan[]>(SEED_TOUR_PLANS);
  const [rcpaAudits, setRcpaAudits] = useState<RcpaAudit[]>(SEED_RCPA_AUDITS);
  const [sampleInventory, setSampleInventory] = useState<SampleBatch[]>(SEED_SAMPLES);
  const [expenses, setExpenses] = useState<ExpenseClaim[]>(SEED_EXPENSES);
  const [fieldAlerts, setFieldAlerts] = useState<FieldAlert[]>(SEED_ALERTS);

  const pushToast = useCallback((title: string, tone: ToastItem['tone'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, title, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const isLiveDb = Boolean(user && user.emailVerified);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser && nextUser.emailVerified) {
        try {
          const userRef = doc(db, 'users', nextUser.uid);
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            const p = snap.data() as UserProfile;
            setProfile(p);
            setActivePortalRole(p.role === 'MR' ? 'MR' : 'RM');
          } else {
            setProfile(null);
          }
          const seedSnap = await getDoc(doc(db, 'meta', 'seed_state'));
          setIsDbSeeded(seedSnap.exists() && Boolean(seedSnap.data()?.seeded));
        } catch (err) {
          console.error('Auth profile check failed:', err);
        }
      } else {
        setProfile(null);
        setIsDbSeeded(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Real-time Firestore subscriptions when authenticated
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;

    const uid = user.uid;
    const unsubs: Array<() => void> = [];

    const subscribe = <T,>(
      colName: string,
      setter: (items: T[]) => void,
      fallbackIfEmpty?: T[]
    ) => {
      const q = query(
        collection(db, colName),
        where('workspaceId', '==', WORKSPACE_ID),
        limit(100)
      );
      const u = onSnapshot(
        q,
        (snap) => {
          const docs = snap.docs.map((d) => d.data() as T);
          if (docs.length > 0) {
            setter(docs);
            if (colName === 'reps') setIsDbSeeded(true);
          } else if (fallbackIfEmpty) {
            setter(fallbackIfEmpty);
          }
        },
        (error) => {
          if (uid) {
            handleFirestoreError(error, OperationType.LIST, colName);
          }
        }
      );
      unsubs.push(u);
    };

    subscribe<FieldRep>('reps', setReps, SEED_REPS);
    subscribe<Doctor>('doctors', setDoctors, SEED_DOCTORS);
    subscribe<DcrReport>('dcrs', setDcrs, SEED_DCRS);
    subscribe<ComplianceLog>('complianceLogs', setComplianceLogs, SEED_COMPLIANCE_LOGS);
    subscribe<TourPlan>('tourPlans', setTourPlans, SEED_TOUR_PLANS);
    subscribe<RcpaAudit>('rcpaAudits', setRcpaAudits, SEED_RCPA_AUDITS);
    subscribe<SampleBatch>('sampleInventory', setSampleInventory, SEED_SAMPLES);
    subscribe<ExpenseClaim>('expenses', setExpenses, SEED_EXPENSES);
    subscribe<FieldAlert>('fieldAlerts', setFieldAlerts, SEED_ALERTS);

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, user]);

  const signInWithGoogle = useCallback(
    async (role: UserRole = 'RM', hq = 'Guwahati HQ', division = 'Gastroenterology & Hepatology') => {
      try {
        const res = await signInWithPopup(auth, googleProvider);
        const signedUser = res.user;
        if (!signedUser.emailVerified) {
          pushToast('Please use a verified Google account to sync with Firestore.', 'warning');
          return false;
        }
        const userRef = doc(db, 'users', signedUser.uid);
        const existingSnap = await getDoc(userRef);
        const nextProfile: UserProfile = {
          uid: signedUser.uid,
          displayName: signedUser.displayName || 'Spacilac User',
          role,
          territoryHq: hq,
          division,
          employeeCode: role === 'MR' ? 'MR-04-2108' : 'RM-NE-0412',
          photoURL: signedUser.photoURL || '',
          workspaceId: WORKSPACE_ID,
          createdAt: existingSnap.exists() ? existingSnap.data().createdAt : serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (existingSnap.exists()) {
          await updateDoc(userRef, {
            displayName: nextProfile.displayName,
            role: nextProfile.role,
            territoryHq: nextProfile.territoryHq,
            division: nextProfile.division,
            employeeCode: nextProfile.employeeCode,
            photoURL: nextProfile.photoURL,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(userRef, nextProfile);
        }
        setProfile(nextProfile);
        setActivePortalRole(role === 'MR' ? 'MR' : 'RM');
        pushToast(`Signed in as ${nextProfile.displayName}`, 'success');
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Google Sign-In was cancelled.';
        pushToast(msg.includes('popup-closed') ? 'Sign-in popup closed.' : msg, 'error');
        return false;
      }
    },
    [pushToast]
  );

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    pushToast('Signed out of Spacilac Frontline.', 'info');
  }, [pushToast]);

  const seedDatabase = useCallback(async () => {
    if (!user || !user.emailVerified) {
      pushToast('Sign in with Google first to initialize Cloud Firestore.', 'warning');
      return;
    }
    setSeeding(true);
    try {
      const batch = writeBatch(db);
      const uid = user.uid;

      SEED_REPS.forEach((r) => {
        batch.set(doc(db, 'reps', r.id), { ...r, updatedAt: serverTimestamp() });
      });
      SEED_DOCTORS.forEach((d) => {
        batch.set(doc(db, 'doctors', d.id), { ...d, createdByUid: uid, updatedAt: serverTimestamp() });
      });
      SEED_DCRS.forEach((d) => {
        batch.set(doc(db, 'dcrs', d.id), {
          ...d,
          createdByUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      SEED_COMPLIANCE_LOGS.forEach((l) => {
        batch.set(doc(db, 'complianceLogs', l.id), {
          ...l,
          createdByUid: uid,
          createdAt: serverTimestamp(),
        });
      });
      SEED_TOUR_PLANS.forEach((t) => {
        batch.set(doc(db, 'tourPlans', t.id), {
          ...t,
          createdByUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      SEED_RCPA_AUDITS.forEach((a) => {
        batch.set(doc(db, 'rcpaAudits', a.id), {
          ...a,
          createdByUid: uid,
          createdAt: serverTimestamp(),
        });
      });
      SEED_SAMPLES.forEach((s) => {
        batch.set(doc(db, 'sampleInventory', s.id), { ...s, updatedAt: serverTimestamp() });
      });
      SEED_EXPENSES.forEach((e) => {
        batch.set(doc(db, 'expenses', e.id), {
          ...e,
          createdByUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      SEED_ALERTS.forEach((al) => {
        batch.set(doc(db, 'fieldAlerts', al.id), {
          ...al,
          createdByUid: uid,
          createdAt: serverTimestamp(),
        });
      });
      batch.set(doc(db, 'meta', 'seed_state'), {
        seeded: true,
        workspaceId: WORKSPACE_ID,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      setIsDbSeeded(true);
      pushToast('Cloud Firestore initialized with pan-India territory data.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'batch-seed');
    } finally {
      setSeeding(false);
    }
  }, [user, pushToast]);

  const submitDcr: AppContextValue['submitDcr'] = useCallback(
    async (input) => {
      const targetDoc = doctors.find((d) => d.id === input.doctorId) || doctors[0];
      if (!targetDoc) {
        return { ok: false, message: 'No physician selected.' };
      }

      const check = evaluateUcpmpSampleCap(targetDoc.annualPacksDispensed, input.samplesDispensed, 12);
      const repName = profile?.displayName || 'Rajesh Kumar';
      const uid = user?.uid || 'local-demo';

      if (!check.allowed) {
        const logEntry: ComplianceLog = {
          id: makeSafeDocId('comp'),
          workspaceId: WORKSPACE_ID,
          type: 'Hard-Stop Intercept',
          doctorName: targetDoc.name,
          brand: input.sampleBrand,
          repName,
          hq: targetDoc.hq,
          attemptedPacks: check.newTotal,
          currentPacks: targetDoc.annualPacksDispensed,
          message: check.message,
          createdByUid: uid,
        };
        setComplianceLogs((prev) => [logEntry, ...prev]);
        if (isLiveDb && isDbSeeded) {
          try {
            await setDoc(doc(db, 'complianceLogs', logEntry.id), {
              ...logEntry,
              createdAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, 'complianceLogs');
          }
        }
        pushToast(check.message, 'error');
        return { ok: false, message: check.message };
      }

      const newDcr: DcrReport = {
        id: makeSafeDocId('dcr'),
        workspaceId: WORKSPACE_ID,
        repId: 'rep-rajesh-ghy',
        repName,
        hq: targetDoc.hq,
        beat: targetDoc.beat,
        doctorId: targetDoc.id,
        doctorName: targetDoc.name,
        clinic: targetDoc.clinic,
        specialty: targetDoc.specialty,
        brandsDetailed: input.brandsDetailed.slice(0, 6),
        samplesDispensed: input.samplesDispensed,
        sampleBrand: input.sampleBrand,
        transcript: input.transcript.slice(0, 1000),
        language: input.language,
        dwellMin: input.dwellMin,
        gpsVerified: true,
        status: 'Pending',
        followUpNote: input.followUpNote.slice(0, 240),
        followUpDate: input.followUpDate || 'Dec 28, 2026',
        createdByUid: uid,
      };

      setDcrs((prev) => [newDcr, ...prev]);
      setDoctors((prev) =>
        prev.map((d) =>
          d.id === targetDoc.id
            ? {
                ...d,
                monthlyCallsDone: Math.min(30, d.monthlyCallsDone + 1),
                annualPacksDispensed: check.newTotal,
                lastVisitDate: 'Dec 21, 2026',
                daysIdle: 0,
                riskLevel: 'Low',
                lastCallNote: input.transcript.slice(0, 380),
              }
            : d
        )
      );
      if (input.samplesDispensed > 0) {
        setSampleInventory((prev) =>
          prev.map((s) => {
            if (s.brandName === input.sampleBrand) {
              const nextInHand = Math.max(0, s.inHand - input.samplesDispensed);
              return {
                ...s,
                dispensed: s.dispensed + input.samplesDispensed,
                inHand: nextInHand,
                status: nextInHand <= 20 ? 'Low Stock' : 'In Stock',
              };
            }
            return s;
          })
        );
      }

      if (isLiveDb && isDbSeeded) {
        try {
          await setDoc(doc(db, 'dcrs', newDcr.id), {
            ...newDcr,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await updateDoc(doc(db, 'doctors', targetDoc.id), {
            monthlyCallsDone: Math.min(30, targetDoc.monthlyCallsDone + 1),
            annualPacksDispensed: check.newTotal,
            lastVisitDate: 'Dec 21, 2026',
            daysIdle: 0,
            riskLevel: 'Low',
            lastCallNote: input.transcript.slice(0, 380),
            updatedAt: serverTimestamp(),
          });
          const matchBatch = sampleInventory.find((s) => s.brandName === input.sampleBrand);
          if (matchBatch && input.samplesDispensed > 0) {
            const nextInHand = Math.max(0, matchBatch.inHand - input.samplesDispensed);
            await updateDoc(doc(db, 'sampleInventory', matchBatch.id), {
              dispensed: matchBatch.dispensed + input.samplesDispensed,
              inHand: nextInHand,
              status: nextInHand <= 20 ? 'Low Stock' : 'In Stock',
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, 'dcrs');
        }
      }

      pushToast(`DCR logged for ${targetDoc.name}. ${check.message}`, check.status === 'Warning' ? 'warning' : 'success');
      return { ok: true, message: check.message };
    },
    [doctors, profile, user, isLiveDb, isDbSeeded, sampleInventory, pushToast]
  );

  const reviewDcr = useCallback(
    async (dcrId: string, status: 'Approved' | 'Query', note?: string) => {
      const cleanNote = (note || (status === 'Approved' ? 'Approved — GPS & UCPMP verified.' : 'Please verify sample strip count.')).slice(0, 240);
      setDcrs((prev) => prev.map((d) => (d.id === dcrId ? { ...d, status, managerNote: cleanNote } : d)));
      if (isLiveDb && isDbSeeded) {
        try {
          await updateDoc(doc(db, 'dcrs', dcrId), {
            status,
            managerNote: cleanNote,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `dcrs/${dcrId}`);
        }
      }
      pushToast(`DCR marked ${status}.`, status === 'Approved' ? 'success' : 'warning');
    },
    [isLiveDb, isDbSeeded, pushToast]
  );

  const approveAllPendingDcrs = useCallback(async () => {
    const pending = dcrs.filter((d) => d.status === 'Pending');
    if (pending.length === 0) return;
    setDcrs((prev) =>
      prev.map((d) =>
        d.status === 'Pending'
          ? { ...d, status: 'Approved', managerNote: 'Batch approved — UCPMP verified.' }
          : d
      )
    );
    if (isLiveDb && isDbSeeded) {
      try {
        const batch = writeBatch(db);
        pending.forEach((p) => {
          batch.update(doc(db, 'dcrs', p.id), {
            status: 'Approved',
            managerNote: 'Batch approved — UCPMP verified.',
            updatedAt: serverTimestamp(),
          });
        });
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, 'dcrs-batch');
      }
    }
    pushToast(`Approved ${pending.length} pending DCR(s).`, 'success');
  }, [dcrs, isLiveDb, isDbSeeded, pushToast]);

  const addDoctor: AppContextValue['addDoctor'] = useCallback(
    async (input) => {
      const uid = user?.uid || 'local-demo';
      const newDoc: Doctor = {
        id: makeSafeDocId('doc'),
        workspaceId: WORKSPACE_ID,
        name: input.name.slice(0, 100),
        specialty: input.specialty.slice(0, 60),
        clinic: input.clinic.slice(0, 120),
        city: input.city.slice(0, 60),
        hq: input.hq.slice(0, 80),
        beat: input.beat.slice(0, 100),
        category: input.category,
        focusBrand: input.focusBrand.slice(0, 60),
        monthlyCallsDone: 0,
        monthlyCallsTarget: input.category === 'Core A+' ? 3 : 2,
        annualPacksDispensed: 0,
        annualQuota: 12,
        lastVisitDate: 'Not visited',
        daysIdle: 0,
        riskLevel: classifyDoctorChurnRisk(0),
        competitorThreat: 'None logged',
        lastCallNote: 'Newly added specialist profile.',
        keyTalkingPoints: `Introduce ${input.focusBrand} clinical dossier and UCPMP-compliant starter guidance.`,
        assignedRepId: 'rep-rajesh-ghy',
        assignedRepName: profile?.displayName || 'Rajesh Kumar',
        lat: input.lat ?? 26.158,
        lng: input.lng ?? 91.778,
        createdByUid: uid,
      };
      setDoctors((prev) => [newDoc, ...prev]);
      if (isLiveDb && isDbSeeded) {
        try {
          await setDoc(doc(db, 'doctors', newDoc.id), { ...newDoc, updatedAt: serverTimestamp() });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'doctors');
        }
      }
      pushToast(`Added ${newDoc.name} to Doctor CRM.`, 'success');
    },
    [user, profile, isLiveDb, isDbSeeded, pushToast]
  );

  const scheduleJointVisit = useCallback(
    async (doctorId: string) => {
      const target = doctors.find((d) => d.id === doctorId);
      if (!target) return;
      const log: ComplianceLog = {
        id: makeSafeDocId('jv'),
        workspaceId: WORKSPACE_ID,
        type: 'Joint Visit Scheduled',
        doctorName: target.name,
        brand: target.focusBrand,
        repName: target.assignedRepName,
        hq: target.hq,
        attemptedPacks: 0,
        currentPacks: target.annualPacksDispensed,
        message: `ASM joint visit scheduled for ${target.name} (${target.daysIdle} days idle; threat: ${target.competitorThreat}).`,
        createdByUid: user?.uid || 'local-demo',
      };
      setComplianceLogs((prev) => [log, ...prev]);
      if (isLiveDb && isDbSeeded) {
        try {
          await setDoc(doc(db, 'complianceLogs', log.id), { ...log, createdAt: serverTimestamp() });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'complianceLogs');
        }
      }
      pushToast(`Joint visit scheduled for ${target.name}.`, 'success');
    },
    [doctors, user, isLiveDb, isDbSeeded, pushToast]
  );

  const logConsentShare = useCallback(
    async (doctorName: string, deckTitle: string) => {
      const log: ComplianceLog = {
        id: makeSafeDocId('cs'),
        workspaceId: WORKSPACE_ID,
        type: 'Consent Share',
        doctorName: doctorName.slice(0, 100),
        brand: deckTitle.slice(0, 80),
        repName: profile?.displayName || 'Rajesh Kumar',
        hq: profile?.territoryHq || 'Guwahati HQ',
        attemptedPacks: 0,
        currentPacks: 0,
        message: `Consent-logged WhatsApp visual-aid share: ${deckTitle}.`,
        createdByUid: user?.uid || 'local-demo',
      };
      setComplianceLogs((prev) => [log, ...prev]);
      if (isLiveDb && isDbSeeded) {
        try {
          await setDoc(doc(db, 'complianceLogs', log.id), { ...log, createdAt: serverTimestamp() });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'complianceLogs');
        }
      }
      pushToast(`Brochure shared with ${doctorName} (consent logged).`, 'success');
    },
    [profile, user, isLiveDb, isDbSeeded, pushToast]
  );

  const updateRepStatus = useCallback(
    async (repId: string, status: RepStatus, lat?: number, lng?: number) => {
      const target = reps.find((r) => r.id === repId);
      if (!target) return;
      const nextLat = lat ?? target.lat;
      const nextLng = lng ?? target.lng;
      setReps((prev) =>
        prev.map((r) => (r.id === repId ? { ...r, status, lat: nextLat, lng: nextLng, speedKmh: status === 'In Transit' ? 24 : 0 } : r))
      );
      if (isLiveDb && isDbSeeded) {
        try {
          await updateDoc(doc(db, 'reps', repId), {
            status,
            lat: nextLat,
            lng: nextLng,
            speedKmh: status === 'In Transit' ? 24 : 0,
            updatedByUid: user?.uid || '',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `reps/${repId}`);
        }
      }
      pushToast(`${target.name} updated to ${status}.`, 'success');
    },
    [reps, user, isLiveDb, isDbSeeded, pushToast]
  );

  const sendFieldAlert: AppContextValue['sendFieldAlert'] = useCallback(
    async (input) => {
      const alert: FieldAlert = {
        id: makeSafeDocId('alt'),
        workspaceId: WORKSPACE_ID,
        title: input.title.slice(0, 100),
        message: input.message.slice(0, 400),
        targetHq: input.targetHq.slice(0, 80),
        priority: input.priority,
        sentByName: profile?.displayName || 'Anurag Das',
        createdByUid: user?.uid || 'local-demo',
      };
      setFieldAlerts((prev) => [alert, ...prev]);
      if (isLiveDb && isDbSeeded) {
        try {
          await setDoc(doc(db, 'fieldAlerts', alert.id), { ...alert, createdAt: serverTimestamp() });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'fieldAlerts');
        }
      }
      pushToast(`Broadcast alert sent to ${input.targetHq}.`, 'success');
    },
    [profile, user, isLiveDb, isDbSeeded, pushToast]
  );

  const reviewTourPlan = useCallback(
    async (planId: string, status: TourPlan['status']) => {
      setTourPlans((prev) => prev.map((t) => (t.id === planId ? { ...t, status } : t)));
      if (isLiveDb && isDbSeeded) {
        try {
          await updateDoc(doc(db, 'tourPlans', planId), { status, updatedAt: serverTimestamp() });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `tourPlans/${planId}`);
        }
      }
      pushToast(`Tour plan marked ${status}.`, status === 'Approved' ? 'success' : 'warning');
    },
    [isLiveDb, isDbSeeded, pushToast]
  );

  const approveAllTourPlans = useCallback(async () => {
    const pending = tourPlans.filter((t) => t.status === 'Pending');
    if (pending.length === 0) return;
    setTourPlans((prev) => prev.map((t) => (t.status === 'Pending' ? { ...t, status: 'Approved' } : t)));
    if (isLiveDb && isDbSeeded) {
      try {
        const batch = writeBatch(db);
        pending.forEach((p) => {
          batch.update(doc(db, 'tourPlans', p.id), { status: 'Approved', updatedAt: serverTimestamp() });
        });
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, 'tourPlans-batch');
      }
    }
    pushToast(`Approved ${pending.length} pending tour plan(s).`, 'success');
  }, [tourPlans, isLiveDb, isDbSeeded, pushToast]);

  const requestTourDeviation: AppContextValue['requestTourDeviation'] = useCallback(
    async (input) => {
      const ratePerKm = input.travelClass === 'Outstation Allowance' ? 32 : input.travelClass === 'Ex-HQ Allowance' ? 22 : 18;
      const plan: TourPlan = {
        id: makeSafeDocId('tp-dev'),
        workspaceId: WORKSPACE_ID,
        repId: 'rep-rajesh-ghy',
        repName: profile?.displayName || 'Rajesh Kumar',
        hq: profile?.territoryHq || 'Guwahati HQ',
        dateRange: input.dateRange.slice(0, 60),
        beat: input.beat.slice(0, 120),
        travelClass: input.travelClass,
        type: 'Deviation Request',
        status: 'Pending',
        distanceKm: Math.max(1, Math.min(2000, Number(input.distanceKm) || 12)),
        estimatedExpense: Math.round((Number(input.distanceKm) || 12) * ratePerKm + 250),
        doctorsPlanned: 4,
        notes: input.notes.slice(0, 300),
        createdByUid: user?.uid || 'local-demo',
      };
      setTourPlans((prev) => [plan, ...prev]);
      if (isLiveDb && isDbSeeded) {
        try {
          await setDoc(doc(db, 'tourPlans', plan.id), {
            ...plan,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'tourPlans');
        }
      }
      pushToast('Deviation request sent to Regional Manager.', 'success');
    },
    [profile, user, isLiveDb, isDbSeeded, pushToast]
  );

  const addRcpaAudit: AppContextValue['addRcpaAudit'] = useCallback(
    async (input) => {
      const audit: RcpaAudit = {
        id: makeSafeDocId('rcpa'),
        workspaceId: WORKSPACE_ID,
        chemistName: input.chemistName.slice(0, 120),
        city: input.city.slice(0, 60),
        hq: input.hq.slice(0, 80),
        beat: input.beat.slice(0, 80),
        repName: profile?.displayName || 'Rajesh Kumar',
        auditedBrands: input.auditedBrands.slice(0, 160),
        spacilacShare: Math.max(0, Math.min(100, input.spacilacShare)),
        topCompetitor: input.topCompetitor.slice(0, 100),
        competitorShare: Math.max(0, Math.min(100, input.competitorShare)),
        invoiceNo: input.invoiceNo.slice(0, 40),
        invoiceTotal: Math.max(0, input.invoiceTotal),
        stockistMatchPct: 98.2,
        stockistName: input.stockistName.slice(0, 120),
        verificationMethod: input.verificationMethod,
        auditDate: 'Dec 21, 2026',
        lat: 26.165,
        lng: 91.778,
        createdByUid: user?.uid || 'local-demo',
      };
      setRcpaAudits((prev) => [audit, ...prev]);
      if (isLiveDb && isDbSeeded) {
        try {
          await setDoc(doc(db, 'rcpaAudits', audit.id), { ...audit, createdAt: serverTimestamp() });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'rcpaAudits');
        }
      }
      pushToast(`RCPA audit logged for ${audit.chemistName}.`, 'success');
    },
    [profile, user, isLiveDb, isDbSeeded, pushToast]
  );

  const requestSampleRefill = useCallback(
    async (skuId: string) => {
      setSampleInventory((prev) =>
        prev.map((s) => (s.id === skuId ? { ...s, status: 'Refill Requested' } : s))
      );
      if (isLiveDb && isDbSeeded) {
        try {
          await updateDoc(doc(db, 'sampleInventory', skuId), {
            status: 'Refill Requested',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `sampleInventory/${skuId}`);
        }
      }
      pushToast('Sample refill request submitted to Guwahati Depot.', 'success');
    },
    [isLiveDb, isDbSeeded, pushToast]
  );

  const acknowledgeSampleDispatch = useCallback(
    async (skuId: string, addUnits: number) => {
      const target = sampleInventory.find((s) => s.id === skuId);
      if (!target) return;
      const nextReceived = target.received + addUnits;
      const nextInHand = target.inHand + addUnits;
      setSampleInventory((prev) =>
        prev.map((s) =>
          s.id === skuId
            ? { ...s, received: nextReceived, inHand: nextInHand, status: 'In Stock' }
            : s
        )
      );
      if (isLiveDb && isDbSeeded) {
        try {
          await updateDoc(doc(db, 'sampleInventory', skuId), {
            received: nextReceived,
            inHand: nextInHand,
            status: 'In Stock',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `sampleInventory/${skuId}`);
        }
      }
      pushToast(`Acknowledged +${addUnits} units of ${target.brandName}.`, 'success');
    },
    [sampleInventory, isLiveDb, isDbSeeded, pushToast]
  );

  const reviewExpense = useCallback(
    async (expenseId: string, status: ExpenseClaim['status']) => {
      setExpenses((prev) => prev.map((e) => (e.id === expenseId ? { ...e, status } : e)));
      if (isLiveDb && isDbSeeded) {
        try {
          await updateDoc(doc(db, 'expenses', expenseId), { status, updatedAt: serverTimestamp() });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `expenses/${expenseId}`);
        }
      }
      pushToast(`Expense claim marked ${status}.`, status === 'Approved' ? 'success' : 'warning');
    },
    [isLiveDb, isDbSeeded, pushToast]
  );

  const approveAllExpenses = useCallback(async () => {
    const pending = expenses.filter((e) => e.status === 'Pending');
    if (pending.length === 0) return;
    setExpenses((prev) => prev.map((e) => (e.status === 'Pending' ? { ...e, status: 'Approved' } : e)));
    if (isLiveDb && isDbSeeded) {
      try {
        const batch = writeBatch(db);
        pending.forEach((p) => {
          batch.update(doc(db, 'expenses', p.id), { status: 'Approved', updatedAt: serverTimestamp() });
        });
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, 'expenses-batch');
      }
    }
    pushToast(`Approved ${pending.length} pending expense claim(s).`, 'success');
  }, [expenses, isLiveDb, isDbSeeded, pushToast]);

  const logAuditExport = useCallback(
    async (label: string) => {
      const log: ComplianceLog = {
        id: makeSafeDocId('exp'),
        workspaceId: WORKSPACE_ID,
        type: 'Audit Export',
        doctorName: 'All Territory Physicians',
        brand: 'Portfolio Wide',
        repName: profile?.displayName || 'Anurag Das',
        hq: 'All India',
        attemptedPacks: 0,
        currentPacks: 0,
        message: `Downloaded ${label} compliance audit CSV.`,
        createdByUid: user?.uid || 'local-demo',
      };
      setComplianceLogs((prev) => [log, ...prev]);
      if (isLiveDb && isDbSeeded) {
        try {
          await setDoc(doc(db, 'complianceLogs', log.id), { ...log, createdAt: serverTimestamp() });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'complianceLogs');
        }
      }
      pushToast(`Exported ${label}.`, 'success');
    },
    [profile, user, isLiveDb, isDbSeeded, pushToast]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      profile,
      authReady,
      isLiveDb,
      isDbSeeded,
      seeding,
      globalSearch,
      setGlobalSearch,
      activePortalRole,
      setActivePortalRole,
      signInWithGoogle,
      signOutUser,
      seedDatabase,
      toasts,
      pushToast,
      dismissToast,
      reps,
      doctors,
      dcrs,
      complianceLogs,
      tourPlans,
      rcpaAudits,
      sampleInventory,
      expenses,
      fieldAlerts,
      submitDcr,
      reviewDcr,
      approveAllPendingDcrs,
      addDoctor,
      scheduleJointVisit,
      logConsentShare,
      updateRepStatus,
      sendFieldAlert,
      reviewTourPlan,
      approveAllTourPlans,
      requestTourDeviation,
      addRcpaAudit,
      requestSampleRefill,
      acknowledgeSampleDispatch,
      reviewExpense,
      approveAllExpenses,
      logAuditExport,
    }),
    [
      user,
      profile,
      authReady,
      isLiveDb,
      isDbSeeded,
      seeding,
      globalSearch,
      activePortalRole,
      signInWithGoogle,
      signOutUser,
      seedDatabase,
      toasts,
      pushToast,
      dismissToast,
      reps,
      doctors,
      dcrs,
      complianceLogs,
      tourPlans,
      rcpaAudits,
      sampleInventory,
      expenses,
      fieldAlerts,
      submitDcr,
      reviewDcr,
      approveAllPendingDcrs,
      addDoctor,
      scheduleJointVisit,
      logConsentShare,
      updateRepStatus,
      sendFieldAlert,
      reviewTourPlan,
      approveAllTourPlans,
      requestTourDeviation,
      addRcpaAudit,
      requestSampleRefill,
      acknowledgeSampleDispatch,
      reviewExpense,
      approveAllExpenses,
      logAuditExport,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
