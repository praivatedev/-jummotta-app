export default function Header({ user, stage, setStage, stages = [], onLogout }) {
  // ✅ FIXED: stages now come from DB (App.jsx loads from stages table), not helpers
  const currentStage = stages.find(s => s.id === stage) || stages[0] || { id: stage, name: stage, route: '' }
  const isAdmin = user?.role === 'admin'
  const myStageId = user?.stage_id || user?.stage // users table uses stage_id

  return (
    <div style={{ position: 'sticky', top: 0, zIndex: 50 }}>
      {/* TOP BAR - DARK PREMIUM */}
      <div style={{ background: '#0F172A', color: 'white', padding: '14px 16px 12px', boxShadow: '0 8px 24px rgba(15,23,42,0.25)' }}>
        <div style={{ maxWidth: 920, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          {/* Logo + Name */}
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', minWidth: 0 }}>
            <div style={{ width: 46, height: 46, borderRadius: 14, background: '#FACC15', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 900, color: '#0F172A', flexShrink: 0, boxShadow: '0 4px 14px rgba(250,204,21,0.4)' }}>J</div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 19, fontWeight: 900, letterSpacing: 0.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>JUMMOTTA <span style={{ color: '#FACC15' }}>StageMarshal</span></div>
              <div style={{ fontSize: 11, opacity: 0.7, marginTop: 1 }}>Jummotta SACCO • Stage Queue Manager</div>
            </div>
          </div>

          {/* User chip */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <div style={{ background: 'rgba(255,255,255,0.10)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 999, padding: '6px 6px 6px 10px', display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 30, height: 30, borderRadius: '50%', background: isAdmin ? '#FACC15' : '#22C55E', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 13, color: '#0F172A' }}>
                {user?.name?.split(' ').map(n => n[0]).join('').slice(0, 2) || 'M'}
              </div>
              <div style={{ lineHeight: 1.2 }}>
                <div style={{ fontWeight: 800, fontSize: 13, maxWidth: 120, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.name}</div>
                <div style={{ fontSize: 11, color: '#FACC15', fontWeight: 700 }}>{isAdmin ? 'ADMIN • ALL' : `MARSHAL • ${myStageId?.toUpperCase()}`}</div>
              </div>
              <button onClick={onLogout} style={{ background: 'rgba(255,255,255,0.15)', border: 'none', color: 'white', padding: '7px 11px', borderRadius: 999, fontWeight: 800, fontSize: 12, cursor: 'pointer' }}>Logout →</button>
            </div>
          </div>
        </div>

        {/* Current stage banner */}
        <div style={{ maxWidth: 920, margin: '12px auto 0', background: 'rgba(250,204,21,0.12)', border: '1px solid rgba(250,204,21,0.25)', borderRadius: 12, padding: '8px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 13, fontWeight: 700 }}>
            <span style={{ color: '#FACC15' }}>● NOW VIEWING: </span>{currentStage.name} <span style={{ opacity: 0.6, fontWeight: 400 }}>• {currentStage.route || ''}</span>
          </div>
          <span style={{ fontSize: 11, background: isAdmin ? '#FACC15' : '#22C55E', color: '#0F172A', padding: '3px 8px', borderRadius: 999, fontWeight: 900, whiteSpace: 'nowrap' }}>{isAdmin ? 'CAN EDIT ALL' : 'YOUR STAGE'}</span>
        </div>
      </div>

      {/* STAGE TABS - PREMIUM PILLS - NOW FROM DB */}
      <div style={{ background: 'white', borderBottom: '1px solid #E2E8F0', boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
        <div style={{ maxWidth: 920, margin: '0 auto', display: 'flex', gap: 8, padding: '12px 16px', overflowX: 'auto' }}>
          {stages.length === 0 && <div style={{ fontSize: 13, color: '#64748B', padding: 8 }}>Loading stages from database...</div>}
          {stages.map(s => {
            const isActive = stage === s.id
            const canEdit = isAdmin || myStageId === s.id
            return (
              <button key={s.id} onClick={() => setStage(s.id)} style={{ flex: 1, minWidth: 140, textAlign: 'left', padding: '11px 14px', borderRadius: 14, border: 'none', cursor: 'pointer', background: isActive ? '#0F172A' : '#F8FAFC', color: isActive ? 'white' : '#0F172A', boxShadow: isActive ? '0 6px 16px rgba(15,23,42,0.25)' : 'inset 0 0 0 1px #E2E8F0', position: 'relative', overflow: 'hidden' }}>
                {isActive && <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, background: '#FACC15' }}></div>}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 900, fontSize: 15 }}>{s.name}</span>
                  {!canEdit && <span style={{ fontSize: 10, background: isActive ? 'rgba(255,255,255,0.2)' : '#E2E8F0', padding: '2px 6px', borderRadius: 999, fontWeight: 700 }}>VIEW ONLY</span>}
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