export default function Header({ user, stage, setStage, stages = [], onLogout }) {
  // ✅ FIXED: stages now come from DB (App.jsx loads from stages table), not helpers
  const currentStage = stages.find(s => s.id === stage) || stages[0] || { id: stage, name: stage, route: '' }
  const isAdmin = user?.role === 'admin'
  const myStageId = user?.stage_id || user?.stage // users table uses stage_id

  return (
    <div style={{ position: 'sticky', top: 0, zIndex: 50, width: '100%', boxSizing: 'border-box' }}>
      <style>{`
        * { box-sizing: border-box; }
        /* ✅ FIX: Force button text visible on iPhone */
        button { -webkit-appearance: none; appearance: none; }
        .header-scroll { scrollbar-width: none; }
        .header-scroll::-webkit-scrollbar { display: none; }
        @media (max-width: 480px) {
          .header-top { flex-direction: column !important; align-items: stretch !important; gap: 10px !important; }
          .header-user-chip { width: 100% !important; justify-content: space-between !important; }
          .header-banner { flex-direction: column !important; align-items: flex-start !important; gap: 6px !important; }
          .header-stage-btn { min-width: 150px !important; flex: 0 0 150px !important; }
        }
      `}</style>

      {/* TOP BAR - DARK PREMIUM */}
      <div style={{ background: '#0F172A', color: 'white', padding: '12px 10px 10px', boxShadow: '0 8px 24px rgba(15,23,42,0.25)', width: '100%', boxSizing: 'border-box' }}>
        <div className="header-top" style={{ maxWidth: 920, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, width: '100%' }}>
          {/* Logo + Name */}
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', minWidth: 0, flex: '1 1 auto' }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, background: '#FACC15', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 900, color: '#0F172A', flexShrink: 0, boxShadow: '0 4px 14px rgba(250,204,21,0.4)' }}>J</div>
            <div style={{ minWidth: 0, flex: '1 1 auto' }}>
              {/* ✅ FIX: clamp font, allow wrap on phone instead of cut off */}
              <div style={{ fontSize: 'clamp(15px, 4.5vw, 19px)', fontWeight: 900, letterSpacing: 0.5, lineHeight: 1.2, wordBreak: 'break-word' }}>JUMMOTTA <span style={{ color: '#FACC15' }}>StageMarshal</span></div>
              <div style={{ fontSize: 11, opacity: 0.7, marginTop: 1, wordBreak: 'break-word' }}>Jummotta SACCO • Stage Queue Manager</div>
            </div>
          </div>

          {/* User chip */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0, width: '100%', maxWidth: 480 }}>
            <div className="header-user-chip" style={{ background: 'rgba(255,255,255,0.10)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 999, padding: '6px 6px 6px 10px', display: 'flex', alignItems: 'center', gap: 8, width: '100%', boxSizing: 'border-box' }}>
              <div style={{ width: 30, height: 30, borderRadius: '50%', background: isAdmin ? '#FACC15' : '#22C55E', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 13, color: '#0F172A', flexShrink: 0 }}>
                {user?.name?.split(' ').map(n => n[0]).join('').slice(0, 2) || 'M'}
              </div>
              <div style={{ lineHeight: 1.2, minWidth: 0, flex: '1 1 auto' }}>
                <div style={{ fontWeight: 800, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.name}</div>
                {/* ✅ FIX: myStageId could be id like "juja-mungetho" — show readable, break word */}
                <div style={{ fontSize: 11, color: '#FACC15', fontWeight: 700, wordBreak: 'break-word' }}>{isAdmin ? 'ADMIN • ALL' : `MARSHAL • ${String(myStageId || '').toUpperCase()}`}</div>
              </div>
              {/* ✅ FIX: explicit white text + WebkitTextFillColor so Logout not invisible on phone */}
              <button onClick={onLogout} style={{ background: 'rgba(255,255,255,0.15)', border: 'none', color: 'white', WebkitTextFillColor: 'white', WebkitAppearance: 'none', appearance: 'none', padding: '8px 12px', borderRadius: 999, fontWeight: 800, fontSize: 12, cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0 }}>Logout →</button>
            </div>
          </div>
        </div>

        {/* Current stage banner */}
        <div className="header-banner" style={{ maxWidth: 920, margin: '10px auto 0', background: 'rgba(250,204,21,0.12)', border: '1px solid rgba(250,204,21,0.25)', borderRadius: 12, padding: '8px 10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', width: '100%', boxSizing: 'border-box' }}>
          <div style={{ fontSize: 13, fontWeight: 700, wordBreak: 'break-word', flex: '1 1 200px', lineHeight: 1.4 }}>
            <span style={{ color: '#FACC15' }}>● NOW VIEWING: </span>{currentStage.name} <span style={{ opacity: 0.6, fontWeight: 400, wordBreak: 'break-word' }}>• {currentStage.route || ''}</span>
          </div>
          <span style={{ fontSize: 11, background: isAdmin ? '#FACC15' : '#22C55E', color: '#0F172A', WebkitTextFillColor: '#0F172A', padding: '4px 8px', borderRadius: 999, fontWeight: 900, whiteSpace: 'nowrap', flexShrink: 0 }}>{isAdmin ? 'CAN EDIT ALL' : 'YOUR STAGE'}</span>
        </div>
      </div>

      {/* STAGE TABS - PREMIUM PILLS - NOW FROM DB */}
      <div style={{ background: 'white', borderBottom: '1px solid #E2E8F0', boxShadow: '0 2px 10px rgba(0,0,0,0.04)', width: '100%', boxSizing: 'border-box' }}>
        <div className="header-scroll" style={{ maxWidth: 920, margin: '0 auto', display: 'flex', gap: 8, padding: '10px', overflowX: 'auto', WebkitOverflowScrolling: 'touch', width: '100%', boxSizing: 'border-box' }}>
          {stages.length === 0 && <div style={{ fontSize: 13, color: '#64748B', padding: 8 }}>Loading stages from database...</div>}
          {stages.map(s => {
            const isActive = stage === s.id
            const canEdit = isAdmin || myStageId === s.id
            return (
              <button key={s.id} onClick={() => setStage(s.id)} className="header-stage-btn" style={{ flex: '1 1 140px', minWidth: 140, textAlign: 'left', padding: '11px 14px', borderRadius: 14, border: 'none', cursor: 'pointer', background: isActive ? '#0F172A' : '#F8FAFC', color: isActive ? 'white' : '#0F172A', WebkitTextFillColor: isActive ? 'white' : '#0F172A', WebkitAppearance: 'none', appearance: 'none', boxShadow: isActive ? '0 6px 16px rgba(15,23,42,0.25)' : 'inset 0 0 0 1px #E2E8F0', position: 'relative', overflow: 'hidden' }}>
                {isActive && <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, background: '#FACC15' }}></div>}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontWeight: 900, fontSize: 14, wordBreak: 'break-word', lineHeight: 1.3 }}>{s.name}</span>
                  {!canEdit && <span style={{ fontSize: 10, background: isActive ? 'rgba(255,255,255,0.2)' : '#E2E8F0', color: isActive ? 'white' : '#0F172A', padding: '2px 6px', borderRadius: 999, fontWeight: 700, whiteSpace: 'nowrap', flexShrink: 0 }}>VIEW ONLY</span>}
                </div>
                <div style={{ fontSize: 11, fontWeight: 400, color: isActive ? 'rgba(255,255,255,0.65)' : '#64748B', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.route || s.name}</div>
                {isActive && <div style={{ fontSize: 10, fontWeight: 800, color: '#FACC15', marginTop: 4 }}>● ACTIVE STAGE</div>}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}