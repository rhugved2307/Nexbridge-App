import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Bookmark, Briefcase, Calendar, Sparkles } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import {
  listMyInvestorInterests,
  listMyMeetings,
  listPublicApprovedProjects,
} from '../../services/firestoreService';
import { InvestorInterest, Meeting, Project } from '../../types/models';
import { StatusIndicator } from '../../components/ui/StatusIndicator';
import { SkeletonCard } from '../../components/ui/Skeleton';

export function InvestorDashboard() {
  const { profile } = useAuth();
  const { theme } = useTheme();
  const [projects, setProjects] = useState<Project[]>([]);
  const [interests, setInterests] = useState<InvestorInterest[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile?.uid) return;
    (async () => {
      setLoading(true);
      try {
        const [pub, ints, mtgs] = await Promise.all([
          listPublicApprovedProjects(30),
          listMyInvestorInterests(profile.uid),
          listMyMeetings(profile.uid),
        ]);
        setProjects(pub);
        setInterests(ints);
        setMeetings(mtgs);
      } finally {
        setLoading(false);
      }
    })();
  }, [profile?.uid]);

  const bookmarkedCount = interests.filter((i) => i.bookmarked).length;
  const stageCounts = projects.reduce<Record<string, number>>((acc, p) => {
    acc[p.stage] = (acc[p.stage] || 0) + 1;
    return acc;
  }, {});
  const chartData = Object.entries(stageCounts).map(([stage, count]) => ({ stage, count }));

  const tooltipStyle =
    theme === 'dark'
      ? { backgroundColor: '#121212', border: '1px solid #262626', borderRadius: '8px', color: '#F5F5F5', fontSize: '12px' }
      : { backgroundColor: '#FFFFFF', border: '1px solid #E5E5E0', borderRadius: '8px', color: '#171717', fontSize: '12px' };

  if (loading) return <SkeletonCard />;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#C25E00] dark:text-[#FF8C1A] uppercase tracking-wider">
            Venture &amp; Deal Diligence
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight">
            Investor Discovery Dashboard
          </h1>
          <p className="mt-1 text-sm text-neutral-600 dark:text-[#A3A3A3]">
            Discover owner-approved, faculty-vetted ventures and manage founder pitch requests.
          </p>
        </div>
        <Link
          to="/investor"
          className="btn-interactive px-4 py-2 rounded-lg text-sm font-semibold bg-[#FF8C1A] text-neutral-950 hover:bg-[#FFA23A] whitespace-nowrap"
        >
          Open Deal Discovery Portal
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Approved Public Deals', value: projects.length, icon: Briefcase },
          { label: 'Bookmarked Ventures', value: bookmarkedCount, icon: Bookmark },
          {
            label: 'Pitch Requests',
            value: interests.filter((i) => i.interestStatus === 'pitch_requested').length,
            icon: Sparkles,
          },
          { label: 'Founder Meetings', value: meetings.length, icon: Calendar },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div
              key={k.label}
              className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-5"
            >
              <div className="flex items-center justify-between text-neutral-500 dark:text-[#A3A3A3]">
                <p className="text-xs font-medium">{k.label}</p>
                <Icon className="w-4 h-4 text-[#FF8C1A]" />
              </div>
              <p className="mt-3 text-2xl font-bold tabular-nums">{k.value}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6">
          <h2 className="text-base font-semibold mb-4">Available Ventures by Stage</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#262626' : '#E5E5E0'} />
                <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#A3A3A3' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#A3A3A3' }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" fill="#F59E0B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6">
          <h2 className="text-base font-semibold mb-3">Recent Meeting Requests</h2>
          {meetings.length === 0 ? (
            <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
              Visit a venture pitch page to request a founder introduction.
            </p>
          ) : (
            <div className="space-y-3">
              {meetings.slice(0, 5).map((m) => (
                <div key={m.id} className="pb-3 border-b last:border-b-0 border-neutral-200 dark:border-[#262626] text-xs">
                  <p className="font-semibold">{m.projectTitle}</p>
                  <p className="text-neutral-500 dark:text-[#A3A3A3] mt-0.5">{m.proposedDate}</p>
                  <div className="mt-1.5">
                    <StatusIndicator status={m.status} />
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
