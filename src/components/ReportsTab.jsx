import { useEffect, useState } from 'react'
import { supabase } from '../utils/supabaseClient'

export default function ReportsTab({ stages, user }) {
  const [loaded, setLoaded] = useState([])
  const [holding, setHolding] = useState([])
  const [filter, setFilter] = useState('all')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10)) // YYYY-MM-DD
  const [loading, setLoading] = useState(true)

  async function loadReport() {
    setLoading(true)
    const start = new Date(date + 'T00:00:00').toISOString()
    const end = new Date(date + 'T23:59:59').toISOString()

    // Loaded today (or selected date) - by loaded_at
    const { data: loadedData } = await supabase.from('queue_entries')
      .select('*, cars:car_id(plate_number), drivers:driver_id(full_name, phone_number)')
      .eq('status', 'Loaded')
      .gte('loaded_at', start)
      .lte('loaded_at', end)
      .order('loaded_at', { ascending: false })

    // Currently On Hold (any date, still holding)
    const { data: holdData } = await supabase.from('queue_entries')
      .select('*, cars:car_id(plate_number), drivers:driver_id(full_name, phone_number)')
      .eq('status', 'On Hold')
      .order('arrival_time')

    setLoaded(loadedData || [])
    setHolding(holdData || [])
    setLoading(false)
  }

  useEffect(() => { loadReport() }, [date])

  const filteredLoaded = filter === 'all' ? loaded : loaded.filter(l => l.stage_id === filter)
  const filteredHolding = filter === 'all' ? holding : holding.filter(h => h.stage_id === filter)

  const totalLoaded = loaded.length
  const perStage = stages.map(s => ({
    ...s,
    count: loaded.filter(l => l.stage_id === s.id).length,
    first: loaded.filter(l => l.stage_id === s.id).sort((a, b) => new Date(a.loaded_at) - new Date(b.loaded_at))[0],
    last: loaded.filter(l => l.stage_id === s.id).sort((a, b) => new Date(b.loaded_at) - new Date(a.loaded_at))[0],
  }))

  function stageName(id) {
    return stages.find(s => s.id === id)?.name || id
  }

  return (
    <div style={{ padding: 12, maxWidth: 920, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div>
          <h2 style={{ margin: 0 }}>📊 Daily Report</h2>
          <div style={{ fontSize: 13, color: '#64748B' }}>Chairman view • All stages • Queue = Temporary</div>
        </div>
        <input type="date" value={date} onChange={e => setDate(e.target.value)} style={{ padding: 10, borderRadius: 10, border: '1px solid #CBD5E1', fontWeight: 'bold' }} />
      </div>

      {/* TOP STATS */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, margin: '14px 0' }}>
        <div style={{ background: '#0F172A', color: 'white', borderRadius: 18, padding: 16 }}>
          <div style={{ fontSize: 11, opacity: 0.7, fontWeight: 700 }}>TOTAL LOADED</div>
          <div style={{ fontSize: 32, fontWeight: 900 }}>{totalLoaded} <span style={{ fontSize: 14, color: '#FACC15' }}>cars</span></div>
          <div style={{ fontSize: 12, opacity: 0.7 }}>{date === new Date().toISOString().slice(0, 10) ? 'Today' : date}</div>
        </div>
        <div style={{ background: '#FEF3C7', borderRadius: 18, padding: 16, border: '1px solid #FDE68A' }}>
          <div style={{ fontSize: 11, color: '#92400E', fontWeight: 700 }}>⏸ ON HOLD NOW</div>
          <div style={{ fontSize: 32, fontWeight: 900, color: '#78350F' }}>{holding.length}</div>
          <div style={{ fontSize: 12, color: '#92400E' }}>Still waiting for driver</div>
        </div>
        <div style={{ background: '#DCFCE7', borderRadius: 18, padding: 16, border: '1px solid #BBF7D0' }}>
          <div style={{ fontSize: 11, color: '#166534', fontWeight: 700 }}>🟢 ACTIVE STAGES</div>
          <div style={{ fontSize: 32, fontWeight: 900, color: '#14532D' }}>{stages.length}</div>
          <div style={{ fontSize: 12, color: '#166534' }}>Jummotta SACCO</div>
        </div>
      </div>

      {/* STAGE FILTER PILLS */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 14, overflowX: 'auto', paddingBottom: 2 }}>
        <button onClick={() => setFilter('all')} style={{ padding: '8px 16px', borderRadius: 999, border: 'none', background: filter === 'all' ? '#0F172A' : 'white', color: filter === 'all' ? 'white' : 'black', fontWeight: 800, whiteSpace: 'nowrap' }}>All • {totalLoaded}</button>
        {perStage.map(s => (
          <button key={s.id} onClick={() => setFilter(s.id)} style={{ padding: '8px 16px', borderRadius: 999, border: 'none', background: filter === s.id ? '#0F172A' : 'white', color: filter === s.id ? 'white' : 'black', fontWeight: 800, whiteSpace: 'nowrap' }}>{s.name} • {s.count}</button>
        ))}
      </div>

      {/* PER-STAGE BREAKDOWN */}
      {filter === 'all' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
          {perStage.map(s => (
            <div key={s.id} style={{ background: 'white', borderRadius: 14, padding: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div><b>{s.name}</b><div style={{ fontSize: 12, color: '#64748B' }}>{s.route || ''}</div></div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 20, fontWeight: 900 }}>{s.count} loaded</div>
                <div style={{ fontSize: 12, color: '#64748B' }}>{s.first ? `First: ${new Date(s.first.loaded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'No loads yet'} • {s.last ? `Last: ${new Date(s.last.loaded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ON HOLD */}
      {filteredHolding.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <h3>⏸ On Hold Now ({filteredHolding.length})</h3>
          {filteredHolding.map(h => (
            <div key={h.id} style={{ background: '#FFFBEB', border: '2px dashed #F59E0B', borderRadius: 12, padding: 12, marginBottom: 8, display: 'flex', justifyContent: 'space-between' }}>
              <div><b>{h.cars?.plate_number}</b> — {h.drivers?.full_name}<div style={{ fontSize: 12, color: '#92400E' }}>Reason: {h.hold_reason || 'Driver not at stage'} • {stageName(h.stage_id)}</div></div>
              <span style={{ fontSize: 12, fontWeight: 800, background: '#FEF3C7', padding: '4px 8px', borderRadius: 20, height: 'fit-content' }}>KEEPING POSITION</span>
            </div>
          ))}
        </div>
      )}

      {/* LOADED LIST */}
      <h3>✅ Loaded {filter === 'all' ? '— All Stages' : `— ${stageName(filter)}`} ({filteredLoaded.length})</h3>
      {loading && <div style={{ background: 'white', padding: 20, borderRadius: 12, textAlign: 'center' }}>Loading report...</div>}
      {!loading && filteredLoaded.length === 0 && <div style={{ background: 'white', padding: 20, borderRadius: 12, textAlign: 'center', color: '#64748B' }}>No cars loaded on {date} {filter !== 'all' ? `for ${stageName(filter)}` : ''} yet.</div>}
      {!loading && filteredLoaded.map(l => (
        <div key={l.id} style={{ background: 'white', padding: 12, borderRadius: 12, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <b style={{ fontSize: 16 }}>{l.cars?.plate_number}</b> — {l.drivers?.full_name || 'No Driver'}
            <div style={{ fontSize: 12, color: '#64748B' }}>{stageName(l.stage_id)} • Arrived: {l.arrival_time ? new Date(l.arrival_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontWeight: 900, color: '#16A34A' }}>Loaded {l.loaded_at ? new Date(l.loaded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}</div>
            <div style={{ fontSize: 12, color: '#64748B' }}>✅ Done</div>
          </div>
        </div>
      ))}

      <div style={{ textAlign: 'center', fontSize: 12, color: '#94A3B8', padding: 16 }}>© Jummotta SACCO — Report is automatic from Queue. No manual entry.</div>
    </div>
  )
}