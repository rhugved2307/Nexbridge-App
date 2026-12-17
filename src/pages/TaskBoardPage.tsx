import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  listMyMemberProjects,
  listProjectTasks,
  updateProjectTask,
} from '../services/firestoreService';
import { Project, ProjectTask, TaskPriority, TaskStatus } from '../types/models';
import { SkeletonCard } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';

const COLUMNS: { key: TaskStatus; label: string; dotColor: string }[] = [
  { key: 'todo', label: 'To Do', dotColor: 'bg-neutral-400' },
  { key: 'in_progress', label: 'In Progress', dotColor: 'bg-[#FF8C1A]' },
  { key: 'review', label: 'In Review', dotColor: 'bg-[#F59E0B]' },
  { key: 'done', label: 'Completed', dotColor: 'bg-emerald-500' },
];

const PRIORITY_BORDER: Record<TaskPriority, string> = {
  high: 'border-l-2 border-l-rose-500',
  medium: 'border-l-2 border-l-[#FF8C1A]',
  low: 'border-l-2 border-l-neutral-400 dark:border-l-neutral-700',
};

export function TaskBoardPage() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<(ProjectTask & { projectTitle: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [projectFilter, setProjectFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');

  const load = async () => {
    if (!profile?.uid) return;
    setLoading(true);
    try {
      const myProjects = await listMyMemberProjects(profile.uid);
      setProjects(myProjects);
      const nested = await Promise.all(
        myProjects.slice(0, 10).map(async (p) => {
          const list = await listProjectTasks(p.id);
          return list.map((t) => ({ ...t, projectTitle: p.title }));
        })
      );
      setTasks(nested.flat());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [profile?.uid]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return tasks.filter((t) => {
      if (projectFilter !== 'All' && t.projectId !== projectFilter) return false;
      if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.projectTitle.toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q)
      );
    });
  }, [tasks, searchQuery, projectFilter, priorityFilter]);

  const moveTask = async (task: ProjectTask, nextStatus: TaskStatus) => {
    await updateProjectTask(task.projectId, task.id, { status: nextStatus });
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t))
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#C25E00] dark:text-[#FF8C1A]">
            Sprint Execution
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Cross-Project Task Board</h1>
          <p className="mt-1 text-sm text-neutral-600 dark:text-[#A3A3A3]">
            Track sprint items across all your active workspaces. Open a project workspace to create new tasks.
          </p>
        </div>
        {projects[0] && (
          <Link
            to={`/projects/${projects[0].id}`}
            className="px-4 py-2 rounded-lg text-sm bg-[#FF8C1A] text-neutral-950 font-semibold hover:bg-[#FFA23A] whitespace-nowrap"
          >
            Manage in Project Workspace
          </Link>
        )}
      </div>

      {/* Filter Bar */}
      {tasks.length > 0 && (
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter tasks by title or workspace..."
              className="w-full pl-10 pr-4 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212]"
            />
          </div>
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212]"
          >
            <option value="All">All Workspaces ({projects.length})</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212]"
          >
            <option value="All">All Priorities</option>
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : tasks.length === 0 ? (
        <EmptyState
          title="No tasks across your projects yet"
          description="Open any project workspace and add tasks under its Kanban tab to track sprints here."
          actionLabel="View Projects"
          onAction={() => navigate('/dashboard')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.key);
            return (
              <div
                key={col.key}
                className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-4 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-[#262626]">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold">
                    <span className={`w-2 h-2 rounded-full ${col.dotColor}`} />
                    <span>{col.label}</span>
                  </span>
                  <span className="text-xs font-mono text-neutral-500 tabular-nums">
                    {colTasks.length}
                  </span>
                </div>
                {colTasks.length === 0 ? (
                  <p className="text-xs text-neutral-500 dark:text-[#A3A3A3] py-4 text-center">
                    No tasks
                  </p>
                ) : (
                  colTasks.map((t) => (
                    <div
                      key={t.id}
                      className={`p-3.5 rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707] space-y-2 ${PRIORITY_BORDER[t.priority]}`}
                    >
                      <Link
                        to={`/projects/${t.projectId}`}
                        className="text-xs text-[#C25E00] dark:text-[#FF8C1A] hover:underline block truncate"
                      >
                        {t.projectTitle}
                      </Link>
                      <p className="text-sm font-medium">{t.title}</p>
                      <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
                        Priority: <span className="capitalize">{t.priority}</span>
                        {t.dueDate ? ` · Due ${t.dueDate}` : ''}
                      </p>
                      <select
                        value={t.status}
                        onChange={(e) => moveTask(t, e.target.value as TaskStatus)}
                        aria-label={`Change status for ${t.title}`}
                        className="w-full mt-1 px-2 py-1 text-xs rounded border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212]"
                      >
                        {COLUMNS.map((opt) => (
                          <option key={opt.key} value={opt.key}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
