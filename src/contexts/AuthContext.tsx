import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase/config';
import { InstitutionMembership, UserProfile, UserRole } from '../types/models';
import { listMyMemberships } from '../services/firestoreService';

const BOOTSTRAP_ADMIN_EMAIL = 'kulkarnirhugved@gmail.com';

interface AuthContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  profile: UserProfile | null;
  memberships: InstitutionMembership[];
  activeRole: UserRole;
  previewRole: UserRole | null;
  setPreviewRole: (role: UserRole | null) => void;
  signInWithGoogle: (requestedRole?: UserRole) => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (params: {
    displayName: string;
    email: string;
    password: string;
    requestedRole: UserRole;
    institutionName?: string;
    departmentName?: string;
    skills?: string[];
  }) => Promise<{ needsVerification: boolean }>;
  resetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshMemberships: () => Promise<void>;
  updateOwnProfile: (patch: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [memberships, setMemberships] = useState<InstitutionMembership[]>([]);
  const [previewRole, setPreviewRole] = useState<UserRole | null>(null);

  const ensureUserProfile = useCallback(
    async (user: User, preferredRole: UserRole = 'student', extra?: {
      displayName?: string;
      institutionName?: string;
      departmentName?: string;
      skills?: string[];
    }) => {
      if (!user.emailVerified) {
        return null;
      }

      const userRef = doc(db, 'users', user.uid);
      const privateRef = doc(db, 'users', user.uid, 'private', 'info');

      try {
        const snap = await getDoc(userRef);
        const isBootstrapAdmin =
          user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL && user.emailVerified;

        if (!snap.exists()) {
          const requestedRole: UserRole = isBootstrapAdmin ? 'admin' : preferredRole;
          const assignedRole: UserRole = isBootstrapAdmin ? 'admin' : 'student';
          const approvalStatus =
            isBootstrapAdmin || requestedRole === 'student' ? 'approved' : 'pending';

          const newProfile: Record<string, unknown> = {
            uid: user.uid,
            displayName: (extra?.displayName || user.displayName || user.email?.split('@')[0] || 'Innovator').slice(0, 120),
            role: assignedRole,
            requestedRole,
            scopedRoles: isBootstrapAdmin ? ['institution_admin'] : ['student', 'developer'],
            platformRole: isBootstrapAdmin ? 'platform_admin' : 'user',
            approvalStatus,
            skills: (extra?.skills || ['Problem Solving', 'Product Design']).slice(0, 15),
            bio: isBootstrapAdmin
              ? 'Platform Administrator and Ecosystem Lead.'
              : 'Building impactful technology projects on NEXBRIDGE.',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };

          if (extra?.institutionName) newProfile.institutionName = extra.institutionName.slice(0, 160);
          if (extra?.departmentName) newProfile.departmentName = extra.departmentName.slice(0, 120);
          if (user.photoURL) newProfile.avatarUrl = user.photoURL.slice(0, 500);

          await setDoc(userRef, newProfile);
          await setDoc(privateRef, {
            uid: user.uid,
            email: (user.email || '').slice(0, 160),
            updatedAt: serverTimestamp(),
          });

          const createdSnap = await getDoc(userRef);
          const createdData = createdSnap.data() as UserProfile | undefined;
          setProfile(createdData || null);
          return createdData || null;
        }

        const existing = snap.data() as UserProfile;
        // Keep bootstrap admin elevated if verified
        if (isBootstrapAdmin && existing.role !== 'admin') {
          await updateDoc(userRef, {
            role: 'admin',
            approvalStatus: 'approved',
            updatedAt: serverTimestamp(),
          });
          const refreshed = await getDoc(userRef);
          const data = refreshed.data() as UserProfile;
          setProfile(data);
          return data;
        }

        setProfile(existing);
        return existing;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
      }
    },
    []
  );

  const refreshMemberships = useCallback(async () => {
    if (!auth.currentUser || !auth.currentUser.emailVerified) {
      setMemberships([]);
      return;
    }
    try {
      const items = await listMyMemberships(auth.currentUser.uid);
      setMemberships(items);
    } catch (err) {
      console.error('Unable to load institution memberships:', err);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user && user.emailVerified) {
        try {
          await ensureUserProfile(user);
          await refreshMemberships();
        } catch (err) {
          console.error('Error loading user profile:', err);
        }
      } else {
        setProfile(null);
        setMemberships([]);
        setPreviewRole(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [ensureUserProfile, refreshMemberships]);

  const signInWithGoogle = async (requestedRole: UserRole = 'student') => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await signInWithPopup(auth, provider);
    await ensureUserProfile(cred.user, requestedRole);
  };

  const loginWithEmail = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    if (!cred.user.emailVerified) {
      await sendEmailVerification(cred.user);
      throw new Error(
        'Please verify your email address before accessing your workspace. A verification link has been sent.'
      );
    }
    await ensureUserProfile(cred.user);
  };

  const registerWithEmail = async (params: {
    displayName: string;
    email: string;
    password: string;
    requestedRole: UserRole;
    institutionName?: string;
    departmentName?: string;
    skills?: string[];
  }) => {
    const cred = await createUserWithEmailAndPassword(auth, params.email, params.password);
    await updateProfile(cred.user, { displayName: params.displayName });
    if (!cred.user.emailVerified) {
      await sendEmailVerification(cred.user);
      window.localStorage.setItem(
        'projectsphere_pending_onboarding',
        JSON.stringify({
          requestedRole: params.requestedRole,
          institutionName: params.institutionName || '',
          departmentName: params.departmentName || '',
          skills: params.skills || [],
        })
      );
      return { needsVerification: true };
    }
    await ensureUserProfile(cred.user, params.requestedRole, params);
    return { needsVerification: false };
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  const resendVerification = async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  };

  const logout = async () => {
    setPreviewRole(null);
    setProfile(null);
    setMemberships([]);
    await signOut(auth);
  };

  const refreshProfile = async () => {
    if (!auth.currentUser || !auth.currentUser.emailVerified) return;
    const snap = await getDoc(doc(db, 'users', auth.currentUser.uid));
    if (snap.exists()) {
      setProfile(snap.data() as UserProfile);
    }
  };

  const updateOwnProfile = async (patch: Partial<UserProfile>) => {
    if (!auth.currentUser) throw new Error('Not signed in');
    const userRef = doc(db, 'users', auth.currentUser.uid);
    const allowedPatch: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    const safeKeys: (keyof UserProfile)[] = [
      'displayName',
      'institutionId',
      'institutionName',
      'departmentId',
      'departmentName',
      'year',
      'bio',
      'skills',
      'avatarUrl',
      'portfolioUrl',
      'githubUrl',
      'linkedinUrl',
      'firmName',
      'expertise',
      'requestedRole',
    ];
    for (const k of safeKeys) {
      if (patch[k] !== undefined) {
        allowedPatch[k] = patch[k];
      }
    }
    try {
      await updateDoc(userRef, allowedPatch);
      await refreshProfile();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${auth.currentUser.uid}`);
    }
  };

  const activeRole: UserRole =
    profile?.role === 'admin' && previewRole ? previewRole : profile?.role || 'student';

  return (
    <AuthContext.Provider
      value={{
        authReady,
        firebaseUser,
        profile,
        memberships,
        activeRole,
        previewRole,
        setPreviewRole,
        signInWithGoogle,
        loginWithEmail,
        registerWithEmail,
        resetPassword,
        resendVerification,
        logout,
        refreshProfile,
        refreshMemberships,
        updateOwnProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
