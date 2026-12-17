import React, { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  createOrGetDirectConversation,
  listApprovedUsers,
  listMyMeetings,
  respondToMeeting,
  sendChatMessage,
  subscribeConversations,
  subscribeMessages,
} from '../services/firestoreService';
import { ChatMessage, Conversation, Meeting, UserProfile } from '../types/models';
import { StatusIndicator } from '../components/ui/StatusIndicator';

export function MessagesPage() {
  const { authReady, firebaseUser, profile } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [draft, setDraft] = useState('');
  const [newRecipientUid, setNewRecipientUid] = useState('');

  useEffect(() => {
    if (!authReady || !firebaseUser?.uid || !firebaseUser.emailVerified) return;
    const unsub = subscribeConversations(firebaseUser.uid, (items) => {
      setConversations(items);
      if (items[0] && !activeConvId) setActiveConvId(items[0].id);
    });
    (async () => {
      const [u, mtgs] = await Promise.all([
        listApprovedUsers(40),
        listMyMeetings(firebaseUser.uid),
      ]);
      setUsers(u.filter((x) => x.uid !== firebaseUser.uid));
      setMeetings(mtgs);
    })();
    return () => unsub();
  }, [authReady, firebaseUser?.uid, firebaseUser?.emailVerified]);

  useEffect(() => {
    if (!authReady || !activeConvId || !firebaseUser?.emailVerified) return;
    const unsub = subscribeMessages(activeConvId, setMessages);
    return () => unsub();
  }, [authReady, activeConvId, firebaseUser?.emailVerified]);

  const handleStartDirect = async () => {
    if (!profile || !newRecipientUid) return;
    const target = users.find((u) => u.uid === newRecipientUid);
    if (!target) return;
    const id = await createOrGetDirectConversation({ me: profile, other: target });
    setActiveConvId(id);
    setNewRecipientUid('');
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConvId || !profile || !draft.trim()) return;
    const text = draft.trim();
    setDraft('');
    await sendChatMessage({
      conversationId: activeConvId,
      senderId: profile.uid,
      senderName: profile.displayName,
      body: text,
    });
  };

  const activeConv = conversations.find((c) => c.id === activeConvId);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#C25E00] dark:text-[#FF8C1A]">
          Real-Time Channels
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">Messages &amp; Meetings</h1>
        <p className="mt-1 text-sm text-neutral-600 dark:text-[#A3A3A3]">
          Real-time one-to-one and project threads secured by participant membership.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[540px]">
        <div className="lg:col-span-4 rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-4 flex flex-col gap-4">
          <div className="flex gap-2">
            <select
              value={newRecipientUid}
              onChange={(e) => setNewRecipientUid(e.target.value)}
              className="flex-1 px-2.5 py-2 text-xs rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            >
              <option value="">New conversation with...</option>
              {users.map((u) => (
                <option key={u.uid} value={u.uid}>
                  {u.displayName} ({u.role})
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!newRecipientUid}
              onClick={handleStartDirect}
              className="px-3 py-2 rounded-lg text-xs bg-[#FF8C1A] text-neutral-950 font-semibold disabled:opacity-50"
            >
              Chat
            </button>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-neutral-200 dark:divide-[#262626]">
            {conversations.length === 0 ? (
              <p className="text-xs text-neutral-500 py-6 text-center">
                No active threads. Select a user above to start messaging.
              </p>
            ) : (
              conversations.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveConvId(c.id)}
                  className={`w-full text-left py-3 px-3 rounded-lg transition-colors ${
                    activeConvId === c.id
                      ? 'bg-[#FF8C1A]/12 text-[#C25E00] dark:text-[#FFA940]'
                      : 'hover:bg-neutral-50 dark:hover:bg-[#191919]'
                  }`}
                >
                  <p className="text-sm font-semibold truncate">{c.title}</p>
                  <p className="text-xs text-neutral-500 dark:text-[#A3A3A3] truncate mt-0.5">
                    {c.lastMessage || 'No messages yet'}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] flex flex-col">
          <div className="px-5 py-4 border-b border-neutral-200 dark:border-[#262626]">
            <h2 className="text-sm font-semibold">
              {activeConv ? activeConv.title : 'Select a conversation'}
            </h2>
          </div>

          <div className="flex-1 p-5 overflow-y-auto space-y-3 max-h-[420px]">
            {!activeConv ? (
              <p className="text-xs text-neutral-500">Pick a thread from the left to view messages.</p>
            ) : messages.length === 0 ? (
              <p className="text-xs text-neutral-500">Send the first message below.</p>
            ) : (
              messages.map((m) => {
                const mine = m.senderId === profile?.uid;
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                  >
                    <span className="text-[11px] text-neutral-500 mb-1">{m.senderName}</span>
                    <div
                      className={`max-w-[85%] px-3.5 py-2.5 rounded-xl text-sm ${
                        mine
                          ? 'bg-[#FF8C1A] text-neutral-950 font-semibold'
                          : 'bg-neutral-100 dark:bg-[#070707] border border-neutral-200 dark:border-[#262626]'
                      }`}
                    >
                      {m.body}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {activeConv && (
            <form
              onSubmit={handleSend}
              className="p-4 border-t border-neutral-200 dark:border-[#262626] flex gap-2"
            >
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm bg-[#FF8C1A] text-neutral-950 font-semibold"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </form>
          )}
        </div>

        <div className="lg:col-span-3 rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-5 space-y-4">
          <h2 className="text-sm font-semibold">Meeting Requests</h2>
          {meetings.length === 0 ? (
            <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
              No meeting requests yet.
            </p>
          ) : (
            <div className="space-y-3">
              {meetings.map((m) => (
                <div
                  key={m.id}
                  className="p-3 rounded-lg border border-neutral-200 dark:border-[#262626] text-xs space-y-1.5"
                >
                  <p className="font-semibold">{m.projectTitle}</p>
                  <p className="text-neutral-500">
                    {m.requesterName} → {m.recipientName}
                  </p>
                  <p className="font-mono text-[11px]">{m.proposedDate}</p>
                  <p className="text-neutral-600 dark:text-[#A3A3A3]">{m.agenda}</p>
                  <div className="flex items-center justify-between pt-1">
                    <StatusIndicator status={m.status} />
                    {m.status === 'pending' && m.recipientUid === profile?.uid && (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await respondToMeeting({ meeting: m, decision: 'accepted' });
                            setMeetings(await listMyMeetings(profile.uid));
                          }}
                          className="px-2 py-1 rounded bg-[#F59E0B] text-neutral-950 font-semibold"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await respondToMeeting({ meeting: m, decision: 'declined' });
                            setMeetings(await listMyMeetings(profile.uid));
                          }}
                          className="px-2 py-1 rounded border border-neutral-200 dark:border-[#262626]"
                        >
                          Decline
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
