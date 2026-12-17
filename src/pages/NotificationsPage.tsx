import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { markNotificationRead, subscribeNotifications } from '../services/firestoreService';
import { AppNotification } from '../types/models';
import { EmptyState } from '../components/ui/EmptyState';

export function NotificationsPage() {
  const { authReady, firebaseUser } = useAuth();
  const [items, setItems] = useState<AppNotification[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (!authReady || !firebaseUser?.uid || !firebaseUser.emailVerified) return;
    const unsub = subscribeNotifications(firebaseUser.uid, setItems);
    return () => unsub();
  }, [authReady, firebaseUser?.uid, firebaseUser?.emailVerified]);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <p className="text-xs font-medium text-[#C25E00] dark:text-[#FF8C1A]">
          Activity Stream
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">Notifications</h1>
        <p className="mt-1 text-sm text-neutral-600 dark:text-[#A3A3A3]">
          Live updates for project evaluations, team invitations, and meeting requests.
        </p>
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="All caught up"
          description="You have no notifications right now."
          actionLabel="Return to Dashboard"
          onAction={() => navigate('/dashboard')}
        />
      ) : (
        <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] divide-y divide-neutral-200 dark:divide-[#262626]">
          {items.map((n) => (
            <div
              key={n.id}
              className={`p-5 flex items-start justify-between gap-4 ${
                !n.read ? 'bg-[#FF8C1A]/5' : ''
              }`}
            >
              <div>
                <p className="text-sm font-semibold">{n.title}</p>
                <p className="mt-1 text-xs text-neutral-600 dark:text-[#A3A3A3]">{n.body}</p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => markNotificationRead(n.id)}
                    className="text-xs font-medium text-[#C25E00] dark:text-[#F59E0B] hover:underline"
                  >
                    Mark read
                  </button>
                )}
                {n.linkPath && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!n.read) await markNotificationRead(n.id);
                      navigate(n.linkPath!);
                    }}
                    className="text-xs font-medium text-[#C25E00] dark:text-[#FF8C1A] hover:underline"
                  >
                    Open
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
