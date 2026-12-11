import { useEffect, useState } from 'react'
import { supabase } from '../utils/supabaseClient'

export default function ReportsTab({ stages, user }) {
  const [loaded, setLoaded] = useState([])
  const [holding, setHolding] = useState([])
  const [waiting, setWaiting] = useState([])
  const [filter, setFilter] = useState('all')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10)) // YYYY-MM-DD
  const [loading, setLoading] = useState(true)
  // ✅ NEW: Which stage page is open — null = main report page
  const [openStageId, setOpenStageId] = useState(null)

  async function loadReport() {
    setLoading(true)
    const start = new Date(date + 'T00:00:00').toISOString()
    const end = new Date(date + 'T23:59:59').toISOString()

    // Loaded on selected date - by loaded_at
    const { data: loadedData } = await supabase.from('queue_entries')
      .select('*, cars:car_id(plate_number), drivers:driver_id(full_name, phone_number)')
      .eq('status', 'Loaded')
      .gte('loaded_at', start)
      .lte('loaded_at', end)
      .order('loaded_at', { ascending: true })

    // Currently On Hold (any date, still holding)
    const { data: holdData } = await supabase.from('queue_entries')
      .select('*, cars:car_id(plate_number), drivers:driver_id(full_name, phone_number)')
      .eq('status', 'On Hold')
      .order('arrival_time')

    // ✅ NEW: Still Waiting today (for that date) — so report shows full picture
    const { data: waitingData } = await supabase.from('queue_entries')
      .select('*, cars:car_id(plate_number), drivers:driver_id(full_name, phone_number)')
      .in('status', ['Waiting'])
      .gte('arrival_time', start)
      .lte('arrival_time', end)
      .order('arrival_time')

    setLoaded(loadedData || [])
    setHolding(holdData || [])
    setWaiting(waitingData || [])
    setLoading(false)
  }

  useEffect(() => { loadReport() }, [date])

  function stageName(id) {
    return stages.find(s => s.id === id)?.name || id
  }

  // ✅ Group loaded cars BY STAGE for the selected date
  const stagesToShow = filter === 'all' ? stages : stages.filter(s => s.id === filter)
  const perStage = stagesToShow.map(s => {
    const list = loaded.filter(l => l.stage_id === s.id).sort((a, b) => new Date(a.loaded_at) - new Date(b.loaded_at))
    const waitingList = waiting.filter(w => w.stage_id === s.id)
    const holdingList = holding.filter(h => h.stage_id === s.id)
    return {
      ...s,
      list,
      count: list.length,
      waitingCount: waitingList.length,
      holdingCount: holdingList.length,
      waitingList,
      holdingList,
      first: list[0],
      last: list[list.length - 1],
    }
  })

  const totalLoaded = loaded.length
  const filteredLoaded = filter === 'all' ? loaded : loaded.filter(l => l.stage_id === filter)
  const filteredHolding = filter === 'all' ? holding : holding.filter(h => h.stage_id === filter)

  const isToday = date === new Date().toISOString().slice(0, 10)

  // ✅ STAGE REPORT PAGE — when admin clicks a stage card
  if (openStageId) {
    const s = perStage.find(x => x.id === openStageId) || stages.find(x => x.id === openStageId)
    const list = loaded.filter(l => l.stage_id === openStageId).sort((a, b) => new Date(a.loaded_at) - new Date(b.loaded_at))
    const waitingList = waiting.filter(w => w.stage_id === openStageId)
    const holdingList = holding.filter(h => h.stage_id === openStageId)
    return (
      <div style={{ padding: 12, maxWidth: 920, margin: '0 auto', width: '100%', boxSizing: 'border-box' }}>
        {/* Back button */}
        <button onClick={() => setOpenStageId(null)} style={{ padding: '10px 16px', borderRadius: 999, border: 'none', background: '#0F172A', color: 'white', fontWeight: 800, cursor: 'pointer', marginBottom: 12 }}>← Back to All Stages</button>

        <div style={{ background: '#0F172A', color: 'white', borderRadius: 18, padding: 16, marginBottom: 12 }}>
          <div style={{ fontSize: 11, opacity: 0.7, letterSpacing: 1, fontWeight: 700 }}>STAGE REPORT • {isToday ? 'TODAY' : date}</div>
          <div style={{ fontSize: 24, fontWeight: 900, marginTop: 4 }}>📍 {stageName(openStageId)}</div>
          <div style={{ fontSize: 13, opacity: 0.7 }}>{s?.route || ''} • {date}</div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginBottom: 14 }}>
          <div style={{ background: '#DCFCE7', borderRadius: 14, padding: 14, border: '1px solid #BBF7D0' }}>
            <div style={{ fontSize: 11, color: '#166534', fontWeight: 700 }}>✅ LOADED</div>
            <div style={{ fontSize: 30, fontWeight: 900, color: '#14532D' }}>{list.length}</div>
          </div>
          <div style={{ background: '#DBEAFE', borderRadius: 14, padding: 14, border: '1px solid #BFDBFE' }}>
            <div style={{ fontSize: 11, color: '#1E40AF', fontWeight: 700 }}>🕐 WAITING</div>
            <div style={{ fontSize: 30, fontWeight: 900, color: '#1E3A8A' }}>{waitingList.length}</div>
          </div>
          <div style={{ background: '#FEF3C7', borderRadius: 14, padding: 14, border: '1px solid #FDE68A' }}>
            <div style={{ fontSize: 11, color: '#92400E', fontWeight: 700 }}>⏸ ON HOLD</div>
            <div style={{ fontSize: 30, fontWeight: 900, color: '#78350F' }}>{holdingList.length}</div>
          </div>
        </div>

        <h3>✅ Loaded in {stageName(openStageId)} — {date} ({list.length})</h3>
        {list.length === 0 && <div style={{ background: 'white', padding: 20, borderRadius: 12, textAlign: 'center', color: '#64748B' }}>No cars loaded in {stageName(openStageId)} on {date}.</div>}
        {list.map((l, idx) => (
          <div key={l.id} style={{ background: 'white', padding: 12, borderRadius: 12, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <span style={{ width: 28, height: 28, borderRadius: '50%', background: '#0F172A', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 900 }}>{idx + 1}</span>
              <div><b style={{ fontSize: 16 }}>{l.cars?.plate_number}</b> — {l.drivers?.full_name || 'No Driver'}<div style={{ fontSize: 12, color: '#64748B' }}>Arrived: {l.arrival_time ? new Date(l.arrival_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}</div></div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontWeight: 900, color: '#16A34A' }}>Loaded {l.loaded_at ? new Date(l.loaded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}</div>
              <div style={{ fontSize: 12, color: '#64748B' }}>✅ Done</div>
            </div>
          </div>
        ))}

        {waitingList.length > 0 && (
          <>
            <h3 style={{ marginTop: 18 }}>🕐 Still Waiting in {stageName(openStageId)} ({waitingList.length})</h3>
            {waitingList.map(w => (
              <div key={w.id} style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 12, padding: 12, marginBottom: 8 }}><b>{w.cars?.plate_number}</b> — {w.drivers?.full_name}<div style={{ fontSize: 12, color: '#1E40AF' }}>Arrived: {w.arrival_time ? new Date(w.arrival_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}</div></div>
            ))}
          </>
        )}

        {holdingList.length > 0 && (
          <>
            <h3 style={{ marginTop: 18 }}>⏸ On Hold in {stageName(openStageId)} ({holdingList.length})</h3>
            {holdingList.map(h => (
              <div key={h.id} style={{ background: '#FFFBEB', border: '2px dashed #F59E0B', borderRadius: 12, padding: 12, marginBottom: 8 }}><b>{h.cars?.plate_number}</b> — {h.drivers?.full_name}<div style={{ fontSize: 12, color: '#92400E' }}>Reason: {h.hold_reason || 'Driver not at stage'}</div></div>
            ))}
          </>
        )}
      </div>
    )
  }

  return (
    <div style={{ padding: 12, maxWidth: 920, margin: '0 auto', width: '100%', boxSizing: 'border-box' }}>
      <style>{`
        input[type="date"] { color: #0F172A !important; -webkit-text-fill-color: #0F172A !important; background: white !important; }
      `}</style>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div>
          <h2 style={{ margin: 0 }}>📊 Daily Report</h2>
          <div style={{ fontSize: 13, color: '#64748B' }}>Chairman view • Each stage separate • {isToday ? 'Today' : date}</div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <label style={{ fontSize: 12, fontWeight: 800, color: '#475569' }}>📅 Pick Date:</label>
          <input type="date" value={date} onChange={e => setDate(e.target.value)} style={{ padding: 10, borderRadius: 10, border: '1px solid #CBD5E1', fontWeight: 'bold', fontSize: 14, background: 'white', color: '#0F172A' }} />
          {!isToday && <button onClick={() => setDate(new Date().toISOString().slice(0, 10))} style={{ padding: '10px 14px', borderRadius: 10, border: 'none', background: '#0F172A', color: 'white', fontWeight: 800, cursor: 'pointer' }}>Today</button>}
        </div>
      </div>

      {/* TOP STATS — for selected date */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, margin: '14px 0' }}>
        <div style={{ background: '#0F172A', color: 'white', borderRadius: 18, padding: 16 }}>
          <div style={{ fontSize: 11, opacity: 0.7, fontWeight: 700 }}>TOTAL LOADED — {isToday ? 'TODAY' : date}</div>
          <div style={{ fontSize: 32, fontWeight: 900 }}>{totalLoaded} <span style={{ fontSize: 14, color: '#FACC15' }}>cars</span></div>
          <div style={{ fontSize: 12, opacity: 0.7 }}>All stages combined</div>
        </div>
        <div style={{ background: '#FEF3C7', borderRadius: 18, padding: 16, border: '1px solid #FDE68A' }}>
          <div style={{ fontSize: 11, color: '#92400E', fontWeight: 700 }}>⏸ ON HOLD NOW</div>
          <div style={{ fontSize: 32, fontWeight: 900, color: '#78350F' }}>{holding.length}</div>
          <div style={{ fontSize: 12, color: '#92400E' }}>Still waiting for driver</div>
        </div>
        <div style={{ background: '#DBEAFE', borderRadius: 18, padding: 16, border: '1px solid #BFDBFE' }}>
          <div style={{ fontSize: 11, color: '#1E40AF', fontWeight: 700 }}>🕐 STILL WAITING</div>
          <div style={{ fontSize: 32, fontWeight: 900, color: '#1E3A8A' }}>{waiting.length}</div>
          <div style={{ fontSize: 12, color: '#1E40AF' }}>Arrived {isToday ? 'today' : `on ${date}`}, not loaded yet</div>
        </div>
        <div style={{ background: '#DCFCE7', borderRadius: 18, padding: 16, border: '1px solid #BBF7D0' }}>
          <div style={{ fontSize: 11, color: '#166534', fontWeight: 700 }}>🟢 STAGES</div>
          <div style={{ fontSize: 32, fontWeight: 900, color: '#14532D' }}>{stages.length}</div>
          <div style={{ fontSize: 12, color: '#166534' }}>Jummotta SACCO</div>
        </div>
      </div>

      {/* STAGE FILTER PILLS — for selected date */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 14, overflowX: 'auto', paddingBottom: 2 }}>
        <button onClick={() => setFilter('all')} style={{ padding: '8px 16px', borderRadius: 999, border: 'none', background: filter === 'all' ? '#0F172A' : 'white', color: filter === 'all' ? 'white' : 'black', fontWeight: 800, whiteSpace: 'nowrap', cursor: 'pointer' }}>All Stages • {totalLoaded}</button>
        {stages.map(s => {
          const c = loaded.filter(l => l.stage_id === s.id).length
          return (
            <button key={s.id} onClick={() => setFilter(s.id)} style={{ padding: '8px 16px', borderRadius: 999, border: 'none', background: filter === s.id ? '#0F172A' : 'white', color: filter === s.id ? 'white' : 'black', fontWeight: 800, whiteSpace: 'nowrap', cursor: 'pointer' }}>{s.name} • {c}</button>
          )
        })}
      </div>

      {/* ✅ REPORT PER STAGE FOR SELECTED DATE — each stage separate */}
      {loading && <div style={{ background: 'white', padding: 20, borderRadius: 12, textAlign: 'center' }}>Loading report for {date}...</div>}
      {!loading && filteredLoaded.length === 0 && (
        <div style={{ background: 'white', padding: 20, borderRadius: 12, textAlign: 'center', color: '#64748B' }}>
          No cars loaded on {date} {filter !== 'all' ? `for ${stageName(filter)}` : ''} yet.
        </div>
      )}

      {!loading && perStage.map(s => (
        // ✅ ONLY CHANGE HERE: whole card is now clickable → opens stage page
        <div key={s.id} onClick={() => setOpenStageId(s.id)} style={{ background: 'white', borderRadius: 18, overflow: 'hidden', marginBottom: 16, boxShadow: '0 4px 18px rgba(15,23,42,0.07)', border: '1px solid #F1F5F9', cursor: 'pointer' }}>
          {/* Stage header */}
          <div style={{ background: '#0F172A', color: 'white', padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <div style={{ fontSize: 17, fontWeight: 900 }}>📍 {s.name}</div>
              <div style={{ fontSize: 12, opacity: 0.7 }}>{s.route || ''} • {date} • <span style={{ color: '#FACC15', fontWeight: 800 }}>Tap to open full report →</span></div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 22, fontWeight: 900 }}>{s.count} <span style={{ fontSize: 12, fontWeight: 600, color: '#FACC15' }}>loaded</span></div>
              <div style={{ fontSize: 11, opacity: 0.7 }}>
                {s.first ? `First ${new Date(s.first.loaded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : '—'} • {s.last ? `Last ${new Date(s.last.loaded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'No loads'}
              </div>
            </div>
          </div>

          {/* Stage summary row */}
          <div style={{ display: 'flex', gap: 8, padding: '10px 16px', background: '#F8FAFC', borderBottom: '1px solid #F1F5F9', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, fontWeight: 800, background: '#DCFCE7', color: '#14532D', padding: '4px 10px', borderRadius: 999 }}>✅ Loaded: {s.count}</span>
            <span style={{ fontSize: 12, fontWeight: 800, background: '#DBEAFE', color: '#1E3A8A', padding: '4px 10px', borderRadius: 999 }}>🕐 Waiting: {s.waitingCount}</span>
            <span style={{ fontSize: 12, fontWeight: 800, background: '#FEF3C7', color: '#92400E', padding: '4px 10px', borderRadius: 999 }}>⏸ On Hold: {s.holdingCount}</span>
          </div>

          {/* Cars loaded in THIS stage on THIS date */}
          <div style={{ padding: '12px 16px' }}>
            {s.list.length === 0 ? (
              <div style={{ fontSize: 13, color: '#94A3B8', textAlign: 'center', padding: '12px 0' }}>No cars loaded in {s.name} on {date}.</div>
            ) : (
              s.list.map((l, idx) => (
                <div key={l.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: idx === s.list.length - 1 ? 'none' : '1px solid #F1F5F9', gap: 8, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', minWidth: 0 }}>
                    <span style={{ width: 28, height: 28, borderRadius: '50%', background: '#0F172A', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 900, flexShrink: 0 }}>{idx + 1}</span>
                    <div style={{ minWidth: 0 }}>
                      <b style={{ fontSize: 15 }}>{l.cars?.plate_number}</b> <span style={{ fontSize: 13, color: '#475569' }}>— {l.drivers?.full_name || 'No Driver'}</span>
                      <div style={{ fontSize: 12, color: '#64748B' }}>Arrived: {l.arrival_time ? new Date(l.arrival_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}</div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontWeight: 900, color: '#16A34A', fontSize: 14 }}>Loaded {l.loaded_at ? new Date(l.loaded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}</div>
                    <div style={{ fontSize: 12, color: '#64748B' }}>✅ Done</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ))}

      {/* ON HOLD — grouped by stage too */}
      {filteredHolding.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <h3>⏸ On Hold Now ({filteredHolding.length})</h3>
          {filteredHolding.map(h => (
            <div key={h.id} style={{ background: '#FFFBEB', border: '2px dashed #F59E0B', borderRadius: 12, padding: 12, marginBottom: 8, display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <div><b>{h.cars?.plate_number}</b> — {h.drivers?.full_name}<div style={{ fontSize: 12, color: '#92400E' }}>Reason: {h.hold_reason || 'Driver not at stage'} • {stageName(h.stage_id)}</div></div>
              <span style={{ fontSize: 12, fontWeight: 800, background: '#FEF3C7', padding: '4px 8px', borderRadius: 20, height: 'fit-content' }}>KEEPING POSITION</span>
            </div>
          ))}
        </div>
      )}

      <div style={{ textAlign: 'center', fontSize: 12, color: '#94A3B8', padding: 16 }}>© Jummotta SACCO — Report is automatic from Queue. Pick a date → See each stage separately. No manual entry.</div>
    </div>
  )
}