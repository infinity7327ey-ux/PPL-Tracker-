import { useState, useEffect, useCallback } from 'react';

const DEFAULT_TEMPLATE = {
  Push: [
    { name: 'Bench Press', sets: 4, reps: '8-10', weight: '' },
    { name: 'Overhead Press', sets: 3, reps: '8-10', weight: '' },
    { name: 'Incline Dumbbell Press', sets: 3, reps: '10-12', weight: '' },
    { name: 'Lateral Raises', sets: 3, reps: '12-15', weight: '' },
    { name: 'Tricep Pushdown', sets: 3, reps: '12-15', weight: '' },
  ],
  Pull: [
    { name: 'Deadlift', sets: 4, reps: '5-6', weight: '' },
    { name: 'Pull-ups', sets: 4, reps: '6-10', weight: '' },
    { name: 'Barbell Row', sets: 3, reps: '8-10', weight: '' },
    { name: 'Face Pulls', sets: 3, reps: '15-20', weight: '' },
    { name: 'Barbell Curl', sets: 3, reps: '10-12', weight: '' },
  ],
  Legs: [
    { name: 'Squat', sets: 4, reps: '6-8', weight: '' },
    { name: 'Romanian Deadlift', sets: 3, reps: '8-10', weight: '' },
    { name: 'Leg Press', sets: 3, reps: '10-12', weight: '' },
    { name: 'Leg Curl', sets: 3, reps: '10-12', weight: '' },
    { name: 'Calf Raises', sets: 4, reps: '15-20', weight: '' },
  ],
};

const DAY_LABELS = { Push: 'P', Pull: 'P', Legs: 'L' };

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function PPLTracker() {
  const [dark, setDark] = useState(true);
  const [view, setView] = useState('log'); // log | history | stats
  const [activeDay, setActiveDay] = useState('Push');
  const [session, setSession] = useState(() =>
    DEFAULT_TEMPLATE[activeDay].map((e) => ({
      ...e,
      id: generateId(),
      loggedSets: Array.from({ length: e.sets }, () => ({
        reps: '',
        weight: '',
        done: false,
      })),
    }))
  );
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('ppl_history') || '[]');
    } catch {
      return [];
    }
  });
  const [notes, setNotes] = useState('');
  const [saved, setSaved] = useState(false);
  const [expandedLog, setExpandedLog] = useState(null);
  const [addExName, setAddExName] = useState('');
  const [addExSets, setAddExSets] = useState('3');
  const [addExReps, setAddExReps] = useState('10');
  const [showAdd, setShowAdd] = useState(false);

  useEffect(() => {
    localStorage.setItem('ppl_history', JSON.stringify(history));
  }, [history]);

  const switchDay = (day) => {
    setActiveDay(day);
    setSession(
      DEFAULT_TEMPLATE[day].map((e) => ({
        ...e,
        id: generateId(),
        loggedSets: Array.from({ length: e.sets }, () => ({
          reps: '',
          weight: '',
          done: false,
        })),
      }))
    );
    setNotes('');
    setSaved(false);
    setShowAdd(false);
  };

  const updateSet = (exIdx, setIdx, field, val) => {
    setSession((prev) => {
      const n = [...prev];
      n[exIdx] = {
        ...n[exIdx],
        loggedSets: n[exIdx].loggedSets.map((s, i) =>
          i === setIdx ? { ...s, [field]: val } : s
        ),
      };
      return n;
    });
  };

  const toggleDone = (exIdx, setIdx) => {
    setSession((prev) => {
      const n = [...prev];
      n[exIdx] = {
        ...n[exIdx],
        loggedSets: n[exIdx].loggedSets.map((s, i) =>
          i === setIdx ? { ...s, done: !s.done } : s
        ),
      };
      return n;
    });
  };

  const addExercise = () => {
    if (!addExName.trim()) return;
    const sets = parseInt(addExSets) || 3;
    setSession((prev) => [
      ...prev,
      {
        name: addExName.trim(),
        sets,
        reps: addExReps,
        weight: '',
        id: generateId(),
        loggedSets: Array.from({ length: sets }, () => ({
          reps: '',
          weight: '',
          done: false,
        })),
      },
    ]);
    setAddExName('');
    setAddExSets('3');
    setAddExReps('10');
    setShowAdd(false);
  };

  const removeExercise = (idx) => {
    setSession((prev) => prev.filter((_, i) => i !== idx));
  };

  const saveSession = () => {
    const entry = {
      id: generateId(),
      day: activeDay,
      date: new Date().toISOString(),
      notes,
      exercises: session.map((ex) => ({
        name: ex.name,
        sets: ex.loggedSets.filter((s) => s.done || s.reps || s.weight),
      })),
    };
    setHistory((prev) => [entry, ...prev]);
    setSaved(true);
  };

  const deleteEntry = (id) => {
    setHistory((prev) => prev.filter((e) => e.id !== id));
  };

  const totalVolume = (entry) =>
    entry.exercises.reduce(
      (acc, ex) =>
        acc +
        ex.sets.reduce((a, s) => {
          const r = parseFloat(s.reps) || 0;
          const w = parseFloat(s.weight) || 0;
          return a + r * w;
        }, 0),
      0
    );

  const completedSets = session.reduce(
    (a, ex) => a + ex.loggedSets.filter((s) => s.done).length,
    0
  );
  const totalSets = session.reduce((a, ex) => a + ex.loggedSets.length, 0);
  const progress = totalSets
    ? Math.round((completedSets / totalSets) * 100)
    : 0;

  // Stats
  const dayCount = { Push: 0, Pull: 0, Legs: 0 };
  history.forEach((e) => {
    if (dayCount[e.day] !== undefined) dayCount[e.day]++;
  });

  const bg = dark ? '#000' : '#fff';
  const fg = dark ? '#fff' : '#000';
  const border = dark ? '1px solid #333' : '1px solid #ddd';
  const muted = dark ? '#666' : '#999';
  const surface = dark ? '#0a0a0a' : '#f5f5f5';
  const surface2 = dark ? '#111' : '#ececec';
  const accent = dark ? '#fff' : '#000';
  const accentFg = dark ? '#000' : '#fff';

  const btn = (active = false, small = false) => ({
    background: active ? accent : 'transparent',
    color: active ? accentFg : fg,
    border: active ? 'none' : border,
    borderRadius: '4px',
    padding: small ? '4px 10px' : '8px 18px',
    fontFamily: "'DM Mono', monospace",
    fontSize: small ? '11px' : '12px',
    fontWeight: active ? '700' : '400',
    cursor: 'pointer',
    letterSpacing: '0.08em',
    transition: 'all 0.15s',
  });

  const input = {
    background: surface2,
    color: fg,
    border,
    borderRadius: '4px',
    padding: '6px 8px',
    fontFamily: "'DM Mono', monospace",
    fontSize: '12px',
    width: '100%',
    boxSizing: 'border-box',
    outline: 'none',
  };

  return (
    <div
      style={{
        background: bg,
        color: fg,
        minHeight: '100vh',
        fontFamily: "'DM Mono', monospace",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Bebas+Neue&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${muted}; border-radius: 2px; }
        input::placeholder { color: ${muted}; }
        textarea::placeholder { color: ${muted}; }
        .set-row:hover { background: ${surface2} !important; }
        .ex-card { transition: box-shadow 0.2s; }
        .nav-tab { transition: all 0.15s; }
        .nav-tab:hover { opacity: 1 !important; }
        .icon-btn:hover { opacity: 0.6 !important; }
        .history-item:hover { background: ${surface2} !important; }
      `}</style>

      {/* Header */}
      <div
        style={{
          borderBottom: border,
          padding: '14px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'sticky',
          top: 0,
          background: bg,
          zIndex: 10,
        }}
      >
        <div>
          <div
            style={{
              fontFamily: "'Bebas Neue', sans-serif",
              fontSize: '26px',
              letterSpacing: '0.12em',
              lineHeight: 1,
            }}
          >
            PPL TRACKER
          </div>
          <div
            style={{
              fontSize: '10px',
              color: muted,
              letterSpacing: '0.15em',
              marginTop: '2px',
            }}
          >
            PUSH · PULL · LEGS
          </div>
        </div>
        <button
          onClick={() => setDark(!dark)}
          style={{ ...btn(), padding: '6px 10px', fontSize: '16px' }}
          title="Toggle theme"
        >
          {dark ? '☀' : '☾'}
        </button>
      </div>

      {/* Nav */}
      <div
        style={{ display: 'flex', borderBottom: border, background: surface }}
      >
        {['log', 'history', 'stats'].map((v) => (
          <button
            key={v}
            className="nav-tab"
            onClick={() => setView(v)}
            style={{
              flex: 1,
              padding: '10px',
              background: 'transparent',
              color: view === v ? fg : muted,
              border: 'none',
              borderBottom:
                view === v ? `2px solid ${fg}` : '2px solid transparent',
              fontFamily: "'DM Mono', monospace",
              fontSize: '11px',
              letterSpacing: '0.15em',
              cursor: 'pointer',
              textTransform: 'uppercase',
              opacity: view === v ? 1 : 0.5,
            }}
          >
            {v}
          </button>
        ))}
      </div>

      {/* LOG VIEW */}
      {view === 'log' && (
        <div style={{ padding: '16px', maxWidth: '600px', margin: '0 auto' }}>
          {/* Day selector */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
            {['Push', 'Pull', 'Legs'].map((d) => (
              <button
                key={d}
                onClick={() => switchDay(d)}
                style={{ ...btn(activeDay === d), flex: 1, padding: '10px' }}
              >
                {d.toUpperCase()}
              </button>
            ))}
          </div>

          {/* Progress bar */}
          <div style={{ marginBottom: '20px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '10px',
                color: muted,
                letterSpacing: '0.1em',
                marginBottom: '6px',
              }}
            >
              <span>PROGRESS</span>
              <span>
                {completedSets}/{totalSets} SETS · {progress}%
              </span>
            </div>
            <div
              style={{
                background: surface2,
                borderRadius: '2px',
                height: '3px',
              }}
            >
              <div
                style={{
                  background: fg,
                  height: '3px',
                  borderRadius: '2px',
                  width: `${progress}%`,
                  transition: 'width 0.3s',
                }}
              />
            </div>
          </div>

          {/* Exercises */}
          {session.map((ex, exIdx) => (
            <div
              key={ex.id}
              className="ex-card"
              style={{
                border,
                borderRadius: '6px',
                marginBottom: '12px',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  padding: '10px 14px',
                  background: surface,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderBottom: border,
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: '13px',
                      fontWeight: '500',
                      letterSpacing: '0.05em',
                    }}
                  >
                    {ex.name}
                  </div>
                  <div
                    style={{
                      fontSize: '10px',
                      color: muted,
                      marginTop: '2px',
                      letterSpacing: '0.1em',
                    }}
                  >
                    {ex.sets} SETS · {ex.reps} REPS
                  </div>
                </div>
                <button
                  className="icon-btn"
                  onClick={() => removeExercise(exIdx)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: muted,
                    cursor: 'pointer',
                    fontSize: '16px',
                    lineHeight: 1,
                  }}
                >
                  ×
                </button>
              </div>
              <div style={{ padding: '8px 14px' }}>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '28px 1fr 1fr 32px',
                    gap: '6px',
                    fontSize: '10px',
                    color: muted,
                    letterSpacing: '0.1em',
                    marginBottom: '6px',
                    paddingLeft: '2px',
                  }}
                >
                  <span>SET</span>
                  <span>KG</span>
                  <span>REPS</span>
                  <span></span>
                </div>
                {ex.loggedSets.map((s, setIdx) => (
                  <div
                    key={setIdx}
                    className="set-row"
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '28px 1fr 1fr 32px',
                      gap: '6px',
                      marginBottom: '5px',
                      alignItems: 'center',
                      borderRadius: '4px',
                      padding: '2px',
                      background: s.done
                        ? dark
                          ? '#111'
                          : '#f0f0f0'
                        : 'transparent',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '11px',
                        color: muted,
                        textAlign: 'center',
                      }}
                    >
                      {setIdx + 1}
                    </div>
                    <input
                      style={input}
                      type="number"
                      placeholder="0"
                      value={s.weight}
                      onChange={(e) =>
                        updateSet(exIdx, setIdx, 'weight', e.target.value)
                      }
                    />
                    <input
                      style={input}
                      type="number"
                      placeholder="0"
                      value={s.reps}
                      onChange={(e) =>
                        updateSet(exIdx, setIdx, 'reps', e.target.value)
                      }
                    />
                    <button
                      onClick={() => toggleDone(exIdx, setIdx)}
                      style={{
                        background: s.done ? fg : 'transparent',
                        border,
                        borderRadius: '4px',
                        width: '28px',
                        height: '28px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '12px',
                        color: s.done ? bg : muted,
                        flexShrink: 0,
                      }}
                    >
                      ✓
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {/* Add exercise */}
          {showAdd ? (
            <div
              style={{
                border,
                borderRadius: '6px',
                padding: '14px',
                marginBottom: '12px',
                background: surface,
              }}
            >
              <div
                style={{
                  fontSize: '11px',
                  color: muted,
                  letterSpacing: '0.1em',
                  marginBottom: '10px',
                }}
              >
                ADD EXERCISE
              </div>
              <input
                style={{ ...input, marginBottom: '8px' }}
                placeholder="Exercise name"
                value={addExName}
                onChange={(e) => setAddExName(e.target.value)}
              />
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '8px',
                  marginBottom: '10px',
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: '10px',
                      color: muted,
                      marginBottom: '4px',
                    }}
                  >
                    SETS
                  </div>
                  <input
                    style={input}
                    type="number"
                    value={addExSets}
                    onChange={(e) => setAddExSets(e.target.value)}
                  />
                </div>
                <div>
                  <div
                    style={{
                      fontSize: '10px',
                      color: muted,
                      marginBottom: '4px',
                    }}
                  >
                    REPS
                  </div>
                  <input
                    style={input}
                    value={addExReps}
                    onChange={(e) => setAddExReps(e.target.value)}
                    placeholder="e.g. 8-12"
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={addExercise}
                  style={{ ...btn(true, true), flex: 1 }}
                >
                  ADD
                </button>
                <button
                  onClick={() => setShowAdd(false)}
                  style={{ ...btn(false, true), flex: 1 }}
                >
                  CANCEL
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowAdd(true)}
              style={{
                ...btn(),
                width: '100%',
                marginBottom: '12px',
                borderStyle: 'dashed',
              }}
            >
              + ADD EXERCISE
            </button>
          )}

          {/* Notes */}
          <div style={{ marginBottom: '16px' }}>
            <div
              style={{
                fontSize: '10px',
                color: muted,
                letterSpacing: '0.1em',
                marginBottom: '6px',
              }}
            >
              SESSION NOTES
            </div>
            <textarea
              style={{ ...input, height: '70px', resize: 'none' }}
              placeholder="How did it feel? PRs? Notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {/* Save */}
          <button
            onClick={saveSession}
            disabled={saved}
            style={{
              ...btn(!saved),
              width: '100%',
              padding: '12px',
              fontSize: '13px',
              letterSpacing: '0.15em',
              opacity: saved ? 0.5 : 1,
              cursor: saved ? 'default' : 'pointer',
            }}
          >
            {saved ? '✓ SESSION SAVED' : 'SAVE SESSION'}
          </button>
        </div>
      )}

      {/* HISTORY VIEW */}
      {view === 'history' && (
        <div style={{ padding: '16px', maxWidth: '600px', margin: '0 auto' }}>
          {history.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '60px 20px',
                color: muted,
              }}
            >
              <div
                style={{
                  fontFamily: "'Bebas Neue', sans-serif",
                  fontSize: '40px',
                  letterSpacing: '0.1em',
                  marginBottom: '8px',
                }}
              >
                NO SESSIONS
              </div>
              <div style={{ fontSize: '11px', letterSpacing: '0.1em' }}>
                LOG YOUR FIRST WORKOUT
              </div>
            </div>
          ) : (
            history.map((entry) => (
              <div
                key={entry.id}
                className="history-item"
                style={{
                  border,
                  borderRadius: '6px',
                  marginBottom: '10px',
                  overflow: 'hidden',
                  transition: 'background 0.15s',
                }}
              >
                <div
                  style={{
                    padding: '12px 14px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    cursor: 'pointer',
                    background: surface,
                  }}
                  onClick={() =>
                    setExpandedLog(expandedLog === entry.id ? null : entry.id)
                  }
                >
                  <div
                    style={{
                      display: 'flex',
                      gap: '12px',
                      alignItems: 'center',
                    }}
                  >
                    <div
                      style={{
                        background: fg,
                        color: bg,
                        borderRadius: '4px',
                        width: '32px',
                        height: '32px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontFamily: "'Bebas Neue', sans-serif",
                        fontSize: '18px',
                        letterSpacing: '0.05em',
                        flexShrink: 0,
                      }}
                    >
                      {entry.day[0]}
                    </div>
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: '500' }}>
                        {entry.day.toUpperCase()} DAY
                      </div>
                      <div
                        style={{
                          fontSize: '10px',
                          color: muted,
                          marginTop: '2px',
                          letterSpacing: '0.08em',
                        }}
                      >
                        {formatDate(entry.date)}
                      </div>
                    </div>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      gap: '12px',
                      alignItems: 'center',
                    }}
                  >
                    <div style={{ textAlign: 'right' }}>
                      <div
                        style={{
                          fontSize: '10px',
                          color: muted,
                          letterSpacing: '0.08em',
                        }}
                      >
                        VOLUME
                      </div>
                      <div style={{ fontSize: '12px' }}>
                        {totalVolume(entry).toLocaleString()} kg
                      </div>
                    </div>
                    <span style={{ color: muted, fontSize: '12px' }}>
                      {expandedLog === entry.id ? '▲' : '▼'}
                    </span>
                  </div>
                </div>
                {expandedLog === entry.id && (
                  <div style={{ padding: '12px 14px', borderTop: border }}>
                    {entry.exercises.map((ex, i) => (
                      <div key={i} style={{ marginBottom: '10px' }}>
                        <div
                          style={{
                            fontSize: '11px',
                            fontWeight: '500',
                            letterSpacing: '0.08em',
                            marginBottom: '4px',
                          }}
                        >
                          {ex.name}
                        </div>
                        {ex.sets.length === 0 ? (
                          <div style={{ fontSize: '10px', color: muted }}>
                            No sets logged
                          </div>
                        ) : (
                          ex.sets.map((s, si) => (
                            <div
                              key={si}
                              style={{
                                fontSize: '10px',
                                color: muted,
                                display: 'flex',
                                gap: '12px',
                                marginBottom: '2px',
                              }}
                            >
                              <span>SET {si + 1}</span>
                              {s.weight && <span>{s.weight} kg</span>}
                              {s.reps && <span>× {s.reps}</span>}
                            </div>
                          ))
                        )}
                      </div>
                    ))}
                    {entry.notes && (
                      <div
                        style={{
                          borderTop: border,
                          paddingTop: '10px',
                          marginTop: '4px',
                        }}
                      >
                        <div
                          style={{
                            fontSize: '10px',
                            color: muted,
                            letterSpacing: '0.1em',
                            marginBottom: '4px',
                          }}
                        >
                          NOTES
                        </div>
                        <div style={{ fontSize: '11px' }}>{entry.notes}</div>
                      </div>
                    )}
                    <button
                      onClick={() => deleteEntry(entry.id)}
                      style={{
                        ...btn(false, true),
                        marginTop: '12px',
                        color: muted,
                      }}
                    >
                      DELETE ENTRY
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* STATS VIEW */}
      {view === 'stats' && (
        <div style={{ padding: '16px', maxWidth: '600px', margin: '0 auto' }}>
          {/* Total counts */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              gap: '8px',
              marginBottom: '20px',
            }}
          >
            {['Push', 'Pull', 'Legs'].map((d) => (
              <div
                key={d}
                style={{
                  border,
                  borderRadius: '6px',
                  padding: '16px 12px',
                  textAlign: 'center',
                  background: surface,
                }}
              >
                <div
                  style={{
                    fontFamily: "'Bebas Neue', sans-serif",
                    fontSize: '36px',
                    lineHeight: 1,
                  }}
                >
                  {dayCount[d]}
                </div>
                <div
                  style={{
                    fontSize: '10px',
                    color: muted,
                    letterSpacing: '0.12em',
                    marginTop: '4px',
                  }}
                >
                  {d.toUpperCase()}
                </div>
              </div>
            ))}
          </div>

          {/* Summary stats */}
          <div
            style={{
              border,
              borderRadius: '6px',
              marginBottom: '12px',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                padding: '10px 14px',
                background: surface,
                borderBottom: border,
                fontSize: '10px',
                letterSpacing: '0.15em',
                color: muted,
              }}
            >
              OVERVIEW
            </div>
            {[
              ['TOTAL SESSIONS', history.length],
              [
                'TOTAL VOLUME',
                `${history
                  .reduce((a, e) => a + totalVolume(e), 0)
                  .toLocaleString()} kg`,
              ],
              [
                'AVG VOLUME/SESSION',
                history.length
                  ? `${Math.round(
                      history.reduce((a, e) => a + totalVolume(e), 0) /
                        history.length
                    ).toLocaleString()} kg`
                  : '—',
              ],
              [
                'LAST WORKOUT',
                history.length
                  ? `${history[0].day} · ${formatDate(history[0].date)}`
                  : '—',
              ],
            ].map(([label, val]) => (
              <div
                key={label}
                style={{
                  padding: '12px 14px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderBottom: border,
                }}
              >
                <span
                  style={{
                    fontSize: '11px',
                    color: muted,
                    letterSpacing: '0.08em',
                  }}
                >
                  {label}
                </span>
                <span style={{ fontSize: '12px', fontWeight: '500' }}>
                  {val}
                </span>
              </div>
            ))}
          </div>

          {/* Recent 5 volumes */}
          {history.length > 1 && (
            <div style={{ border, borderRadius: '6px', overflow: 'hidden' }}>
              <div
                style={{
                  padding: '10px 14px',
                  background: surface,
                  borderBottom: border,
                  fontSize: '10px',
                  letterSpacing: '0.15em',
                  color: muted,
                }}
              >
                RECENT VOLUME TREND
              </div>
              <div style={{ padding: '14px' }}>
                {history
                  .slice(0, 6)
                  .reverse()
                  .map((e, i, arr) => {
                    const vol = totalVolume(e);
                    const maxVol = Math.max(...arr.map(totalVolume));
                    const pct = maxVol ? (vol / maxVol) * 100 : 0;
                    return (
                      <div key={e.id} style={{ marginBottom: '8px' }}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: '10px',
                            color: muted,
                            marginBottom: '4px',
                          }}
                        >
                          <span>
                            {e.day} · {formatDate(e.date)}
                          </span>
                          <span>{vol.toLocaleString()} kg</span>
                        </div>
                        <div
                          style={{
                            background: surface2,
                            borderRadius: '2px',
                            height: '3px',
                          }}
                        >
                          <div
                            style={{
                              background: fg,
                              height: '3px',
                              borderRadius: '2px',
                              width: `${pct}%`,
                              transition: 'width 0.5s',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {history.length === 0 && (
            <div
              style={{
                textAlign: 'center',
                padding: '40px 20px',
                color: muted,
              }}
            >
              <div
                style={{
                  fontFamily: "'Bebas Neue', sans-serif",
                  fontSize: '32px',
                  letterSpacing: '0.1em',
                  marginBottom: '6px',
                }}
              >
                NO DATA YET
              </div>
              <div style={{ fontSize: '11px', letterSpacing: '0.1em' }}>
                LOG SESSIONS TO SEE STATS
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
