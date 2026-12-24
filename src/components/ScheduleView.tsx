import React, { useState } from 'react';
import { Calendar, Download, Plus, Trash2 } from 'lucide-react';
import { PRIORITIES, TASK_CATEGORIES, getAllCourses, localDateStr } from '../data/curriculum';
import { relativeDueLabel } from '../lib/academicEngine';
import { exportCalendarIcs, triggerDownload } from '../lib/storage';
import type { AppState, ScheduleSlot, TaskItem } from '../types';

const DAYS: ScheduleSlot['day'][] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface ScheduleViewProps {
  state: AppState;
  onAddSlot: (s: ScheduleSlot) => void;
  onDeleteSlot: (id: string) => void;
  onAddTask: (t: TaskItem) => void;
  onToggleTask: (id: TaskItem['id']) => void;
  onDeleteTask: (id: TaskItem['id']) => void;
  onNotify: (msg: string) => void;
}

export function ScheduleView({
  state,
  onAddSlot,
  onDeleteSlot,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onNotify,
}: ScheduleViewProps) {
  const [tab, setTab] = useState<'timetable' | 'tasks'>('timetable');
  const courses = getAllCourses(state);

  const [slotCourse, setSlotCourse] = useState(state.currentCourses[0] || 'CPE 222');
  const [slotDay, setSlotDay] = useState<ScheduleSlot['day']>('Mon');
  const [slotStart, setSlotStart] = useState('08:00');
  const [slotEnd, setSlotEnd] = useState('09:30');
  const [slotRoom, setSlotRoom] = useState('');
  const [slotInst, setSlotInst] = useState('');
  const [slotType, setSlotType] = useState<ScheduleSlot['type']>('Lecture');

  const [taskCourse, setTaskCourse] = useState(state.currentCourses[0] || 'CPE 222');
  const [taskName, setTaskName] = useState('');
  const [taskDate, setTaskDate] = useState(localDateStr());
  const [taskTime, setTaskTime] = useState('23:59');
  const [taskCat, setTaskCat] = useState('Exam');
  const [taskPri, setTaskPri] = useState<TaskItem['p']>('High');
  const [taskNote, setTaskNote] = useState('');

  const handleAddSlot = (e: React.FormEvent) => {
    e.preventDefault();
    onAddSlot({
      id: `sl-${Date.now()}`,
      courseCode: slotCourse,
      day: slotDay,
      startTime: slotStart,
      endTime: slotEnd,
      room: slotRoom.trim() || 'TBA',
      instructor: slotInst.trim() || 'TBA',
      section: state.profile.section || '',
      type: slotType,
    });
    setSlotRoom('');
    setSlotInst('');
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskName.trim()) return;
    onAddTask({
      id: Date.now(),
      k: taskCourse,
      n: taskName.trim(),
      d: taskDate,
      time: taskTime,
      c: taskCat,
      p: taskPri,
      note: taskNote.trim(),
      done: false,
      subs: [],
    });
    setTaskName('');
    setTaskNote('');
  };

  const handleExportIcs = () => {
    triggerDownload('slsu-cpe-schedule.ics', exportCalendarIcs(state), 'text/calendar;charset=utf-8');
    onNotify('Exported calendar (.ics) file.');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--ink)]">Schedule &amp; Deadlines</h1>
          <p className="text-sm text-[var(--mute)]">Weekly class timetable, exams, assignments, and project deadlines.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="flex gap-1 rounded-xl bg-[var(--surface-muted)] p-1">
            <button
              type="button"
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${tab === 'timetable' ? 'bg-[var(--surface)] shadow-xs' : 'text-[var(--mute)]'}`}
              onClick={() => setTab('timetable')}
            >
              Timetable ({state.schedule.length})
            </button>
            <button
              type="button"
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${tab === 'tasks' ? 'bg-[var(--surface)] shadow-xs' : 'text-[var(--mute)]'}`}
              onClick={() => setTab('tasks')}
            >
              Exams &amp; Deadlines ({state.tasks.filter((t) => !t.done).length})
            </button>
          </div>
          <button type="button" className="os-btn os-btn-ghost text-xs" onClick={handleExportIcs}>
            <Download className="h-3.5 w-3.5" /> Export .ICS
          </button>
        </div>
      </div>

      {tab === 'timetable' && (
        <div className="space-y-4">
          <form onSubmit={handleAddSlot} className="os-card grid gap-2.5 p-4 sm:grid-cols-7">
            <select className="os-input sm:col-span-2" value={slotCourse} onChange={(e) => setSlotCourse(e.target.value)}>
              {courses.map((c) => (
                <option key={c.k} value={c.k}>{c.k} — {c.n}</option>
              ))}
            </select>
            <select className="os-input" value={slotDay} onChange={(e) => setSlotDay(e.target.value as ScheduleSlot['day'])}>
              {DAYS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <input type="time" className="os-input font-mono" value={slotStart} onChange={(e) => setSlotStart(e.target.value)} required />
            <input type="time" className="os-input font-mono" value={slotEnd} onChange={(e) => setSlotEnd(e.target.value)} required />
            <select className="os-input" value={slotType} onChange={(e) => setSlotType(e.target.value as ScheduleSlot['type'])}>
              <option value="Lecture">Lecture</option>
              <option value="Laboratory">Lab</option>
              <option value="Recitation">Recitation</option>
              <option value="Seminar">Seminar</option>
            </select>
            <button type="submit" className="os-btn os-btn-primary">
              <Plus className="h-4 w-4" /> Add Class
            </button>
            <input className="os-input sm:col-span-3" placeholder="Room / Lab (e.g. CpE 201)" value={slotRoom} onChange={(e) => setSlotRoom(e.target.value)} />
            <input className="os-input sm:col-span-4" placeholder="Instructor (optional)" value={slotInst} onChange={(e) => setSlotInst(e.target.value)} />
          </form>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {DAYS.map((day) => {
              const slots = state.schedule
                .filter((s) => s.day === day)
                .sort((a, b) => a.startTime.localeCompare(b.startTime));
              return (
                <section key={day} className="os-card p-4">
                  <h2 className="mb-3 flex items-center gap-1.5 font-display text-sm font-bold text-[var(--ink)]">
                    <Calendar className="h-4 w-4 text-[var(--pine)]" /> {day}
                  </h2>
                  {slots.length === 0 ? (
                    <p className="text-xs text-[var(--mute)]">No classes scheduled.</p>
                  ) : (
                    <div className="space-y-2">
                      {slots.map((s) => (
                        <div key={s.id} className="os-card-flat flex items-start justify-between gap-2 p-2.5">
                          <div className="min-w-0">
                            <div className="font-mono text-xs font-bold text-[var(--pine)]">
                              {s.startTime}–{s.endTime} · {s.courseCode}
                            </div>
                            <div className="mt-0.5 text-xs text-[var(--ink)]">
                              {s.type} · {s.room}
                            </div>
                            {s.instructor && <div className="text-[11px] text-[var(--mute)]">{s.instructor}</div>}
                          </div>
                          <button
                            type="button"
                            className="text-[var(--mute)] hover:text-[var(--bad)]"
                            onClick={() => onDeleteSlot(s.id)}
                            aria-label={`Remove ${s.courseCode} class`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'tasks' && (
        <div className="space-y-4">
          <form onSubmit={handleAddTask} className="os-card grid gap-2.5 p-4 sm:grid-cols-6">
            <select className="os-input sm:col-span-2" value={taskCourse} onChange={(e) => setTaskCourse(e.target.value)}>
              {courses.map((c) => (
                <option key={c.k} value={c.k}>{c.k} — {c.n}</option>
              ))}
            </select>
            <input className="os-input sm:col-span-2" placeholder="Exam / deadline title" value={taskName} onChange={(e) => setTaskName(e.target.value)} required />
            <input type="date" className="os-input font-mono sm:col-span-1" value={taskDate} onChange={(e) => setTaskDate(e.target.value)} required />
            <input type="time" className="os-input font-mono sm:col-span-1" value={taskTime} onChange={(e) => setTaskTime(e.target.value)} />
            <select className="os-input sm:col-span-1" value={taskCat} onChange={(e) => setTaskCat(e.target.value)}>
              {TASK_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select className="os-input sm:col-span-1" value={taskPri} onChange={(e) => setTaskPri(e.target.value as TaskItem['p'])}>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <input className="os-input sm:col-span-3" placeholder="Notes (topics, submission details…)" value={taskNote} onChange={(e) => setTaskNote(e.target.value)} />
            <button type="submit" className="os-btn os-btn-primary sm:col-span-1">
              <Plus className="h-4 w-4" /> Add
            </button>
          </form>

          {state.tasks.length === 0 ? (
            <div className="os-card p-8 text-center text-sm text-[var(--mute)]">
              No exams, labs, or deadlines tracked yet.
            </div>
          ) : (
            <div className="os-card divide-y divide-[var(--line)] overflow-hidden">
              {[...state.tasks]
                .sort((a, b) => Number(a.done) - Number(b.done) || a.d.localeCompare(b.d))
                .map((t) => (
                  <div key={String(t.id)} className="flex items-start justify-between gap-3 px-4 py-3">
                    <label className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={t.done}
                        onChange={() => onToggleTask(t.id)}
                        className="mt-1 h-4 w-4 accent-[var(--pine)]"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[var(--pine)]">{t.k}</span>
                          <span className="os-badge bg-[var(--surface-muted)] text-[var(--mute)]">{t.c}</span>
                          <span
                            className={`os-badge ${
                              t.p === 'High'
                                ? 'bg-[var(--bad-soft)] text-[var(--bad)]'
                                : t.p === 'Medium'
                                  ? 'bg-[var(--gold-soft)] text-[var(--warn)]'
                                  : 'bg-[var(--surface-muted)] text-[var(--mute)]'
                            }`}
                          >
                            {t.p}
                          </span>
                        </div>
                        <div className={`mt-0.5 text-sm font-semibold ${t.done ? 'line-through text-[var(--mute)]' : 'text-[var(--ink)]'}`}>
                          {t.n}
                        </div>
                        <div className="text-xs text-[var(--mute)]">
                          {t.d} {t.time ? `· ${t.time}` : ''} · {t.done ? 'Completed' : relativeDueLabel(t.d)}
                          {t.note ? ` — ${t.note}` : ''}
                        </div>
                      </div>
                    </label>
                    <button
                      type="button"
                      className="text-[var(--mute)] hover:text-[var(--bad)]"
                      onClick={() => onDeleteTask(t.id)}
                      aria-label={`Delete task ${t.n}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
