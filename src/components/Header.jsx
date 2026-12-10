export default function Header({ user, stage, setStage, stages = [], onLogout }) {
  const currentStage = stages.find(s => s.id === stage) || stages[0] || { id: stage, name: stage, route: '' }
  const isAdmin = user?.role === 'admin'
  const myStageId = user?.stage_id || user?.stage

  return (
    <div style={{ position: 'sticky', top: 0, zIndex: 50, width: '100%', boxSizing: 'border-box' }}>
      <style>{`
        * { box-sizing: border-box; }
        button { -webkit-appearance: none; appearance: none; }
        .header-scroll { scrollbar-width: none; -ms-overflow-style: none; }
        .header-scroll::-webkit-scrollbar { display: none; }
        @media (max-width: 480px) {
          .header-logo { width: 34px !important; height: 34px !important; font-size: 17px !important; border-radius: 9px !important; }
          .header-title { font-size: 13px !important; letter-spacing: 0 !important; }
          .header-sub { font-size: 10px !important; display: block !important; white-space: normal !important; line-height: 1.3 !important; }
          .header-user-name { display: none !important; }
          .header-logout { padding: 6px 8px !important; font-size: 11px !important; }
          .header-banner { padding: 6px 10px !important; }
          .header-banner-route { display: none !important; }
          .header-stage-btn { min-width: 130px !important; flex: 0 0 130px !important; padding: 8px 10px !important; }
        }
      `}</style>

      {/* TOP BAR — stays 1 row on phone */}
      <div style={{ background: '#0F172A', color: 'white', padding: '10px', boxShadow: '0 8px 24px rgba(15,23,42,0.25)', width: '100%' }}>
        <div style={{ maxWidth: 920, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, width: '100%' }}>
          {/* Logo + Name */}
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', minWidth: 0, flex: '1 1 auto' }}>
            <div className="header-logo" style={{ width: 42, height: 42, borderRadius: 12, background: '#FACC15', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 900, color: '#0F172A', flexShrink: 0 }}>J</div>
            <div style={{ minWidth: 0, flex: '1 1 auto', lineHeight: 1.2 }}>
              <div className="header-title" style={{ fontSize: 17, fontWeight: 900, letterSpacing: 0.3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>JUMMOTTA <span style={{ color: '#FACC15' }}>StageMarshal</span></div>
              {/* ✅ KEPT ON PHONE — now wraps to 2 lines instead of hidden */}
              <div className="header-sub" style={{ fontSize: 11, opacity: 0.75, marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Jummotta SACCO • Stage Queue Manager</div>
            </div>
          </div>

          {/* User chip — hides name only, keeps avatar + Logout so subtitle has room */}
          <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
            <div style={{ background: 'rgba(255,255,255,0.10)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 999, padding: '4px 4px 4px 8px', display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: isAdmin ? '#FACC15' : '#22C55E', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 12, color: '#0F172A', flexShrink: 0 }}>
                {user?.name?.split(' ').map(n => n[0]).join('').slice(0, 2) || 'M'}
              </div>
              <div className="header-user-name" style={{ lineHeight: 1.2, minWidth: 0 }}>
                <div style={{ fontWeight: 800, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 110 }}>{user?.name}</div>
                <div style={{ fontSize: 11, color: '#FACC15', fontWeight: 700, whiteSpace: 'nowrap' }}>{isAdmin ? 'ADMIN • ALL' : `MARSHAL • ${String(myStageId || '').toUpperCase()}`}</div>
              </div>
              <button onClick={onLogout} className="header-logout" style={{ background: 'rgba(255,255,255,0.15)', border: 'none', color: 'white', WebkitTextFillColor: 'white', padding: '7px 11px', borderRadius: 999, fontWeight: 800, fontSize: 12, cursor: 'pointer', whiteSpace: 'nowrap' }}>Logout →</button>
            </div>
          </div>
        </div>

        {/* Banner — stays 1 row */}
        <div className="header-banner" style={{ maxWidth: 920, margin: '8px auto 0', background: 'rgba(250,204,21,0.12)', border: '1px solid rgba(250,204,21,0.25)', borderRadius: 10, padding: '7px 10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, width: '100%' }}>
          <div style={{ fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0, flex: '1 1 auto' }}>
            <span style={{ color: '#FACC15' }}>● NOW: </span>{currentStage.name} <span className="header-banner-route" style={{ opacity: 0.6, fontWeight: 400 }}>• {currentStage.route || ''}</span>
          </div>
          <span style={{ fontSize: 11, background: isAdmin ? '#FACC15' : '#22C55E', color: '#0F172A', WebkitTextFillColor: '#0F172A', padding: '3px 8px', borderRadius: 999, fontWeight: 900, whiteSpace: 'nowrap', flexShrink: 0 }}>{isAdmin ? 'CAN EDIT ALL' : 'YOUR STAGE'}</span>
        </div>
      </div>

      {/* STAGE TABS — swipe sideways */}
      <div style={{ background: 'white', borderBottom: '1px solid #E2E8F0', width: '100%' }}>
        <div className="header-scroll" style={{ maxWidth: 920, margin: '0 auto', display: 'flex', gap: 8, padding: '10px', overflowX: 'auto', WebkitOverflowScrolling: 'touch', width: '100%' }}>
          {stages.length === 0 && <div style={{ fontSize: 13, color: '#64748B', padding: 8 }}>Loading stages from database...</div>}
          {stages.map(s => {
            const isActive = stage === s.id
            const canEdit = isAdmin || myStageId === s.id
            return (
              <button key={s.id} onClick={() => setStage(s.id)} className="header-stage-btn" style={{ flex: '1 1 140px', minWidth: 140, textAlign: 'left', padding: '10px 12px', borderRadius: 12, border: 'none', cursor: 'pointer', background: isActive ? '#0F172A' : '#F8FAFC', color: isActive ? 'white' : '#0F172A', WebkitTextFillColor: isActive ? 'white' : '#0F172A', boxShadow: isActive ? '0 6px 16px rgba(15,23,42,0.25)' : 'inset 0 0 0 1px #E2E8F0', position: 'relative', overflow: 'hidden' }}>
                {isActive && <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, background: '#FACC15' }}></div>}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontWeight: 900, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.name}</span>
                  {!canEdit && <span style={{ fontSize: 10, background: isActive ? 'rgba(255,255,255,0.2)' : '#E2E8F0', color: isActive ? 'white' : '#0F172A', padding: '2px 6px', borderRadius: 999, fontWeight: 700, whiteSpace: 'nowrap', flexShrink: 0 }}>VIEW ONLY</span>}
                </div>
                <div style={{ fontSize: 11, fontWeight: 400, color: isActive ? 'rgba(255,255,255,0.65)' : '#64748B', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.route || s.name}</div>
                {isActive && <div style={{ fontSize: 10, fontWeight: 800, color: '#FACC15', marginTop: 3 }}>● ACTIVE STAGE</div>}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}