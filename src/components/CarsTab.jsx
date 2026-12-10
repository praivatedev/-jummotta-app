import { useState } from 'react'
import { supabase } from '../utils/supabaseClient'

// ✅ Vehicle type only — NO capacity anywhere in this file
const VEHICLE = {
  '8-seater': { icon: '🚐', bg: '#DCFCE7', label: '8-Seater' },
  '11-seater': { icon: '🚐', bg: '#FEF3C7', label: '11-Seater' },
}

// ✅ FIX: Force dark text in ALL inputs — stops white-on-white while adding car on phone
const INPUT_STYLE = { padding: 12, borderRadius: 10, border: '1px solid #E2E8F0', width: '100%', boxSizing: 'border-box', fontSize: 15, background: 'white', color: '#0F172A', WebkitTextFillColor: '#0F172A', WebkitAppearance: 'none', appearance: 'none', outline: 'none' }

// ✅ Only colors — NO stage names, NO stage ids
const STAGE_COLORS = [
  { bg: '#FEF08A', text: '#713F12' },
  { bg: '#BFDBFE', text: '#1E3A8A' },
  { bg: '#E9D5FF', text: '#581C87' },
]

export default function CarsTab({ cars, drivers, user, stages = [], onReload }) {
  const [showForm, setShowForm] = useState(false)
  const [editingCar, setEditingCar] = useState(null)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [form, setForm] = useState({ plate_number: '', vehicle_type: '8-seater', colour: 'White', home_stage: stages[0]?.id || '', assigned_driver_id: '', status: 'Active' })
  const isAdmin = user?.role === 'admin'

  function getStage(id) {
    const idx = stages.findIndex(s => s.id === id)
    if (idx >= 0) {
      const c = STAGE_COLORS[idx % STAGE_COLORS.length]
      return { label: stages[idx].name, bg: c.bg, text: c.text }
    }
    return { label: id || '—', bg: '#BBF7D0', text: '#14532D' }
  }

  function startAdd() { setEditingCar(null); setForm({ plate_number: '', vehicle_type: '8-seater', colour: 'White', home_stage: stages[0]?.id || '', assigned_driver_id: '', status: 'Active' }); setShowForm(true) }
  function startEdit(c) { setEditingCar(c); setForm({ plate_number: c.plate_number, vehicle_type: c.vehicle_type || '8-seater', colour: c.colour || 'White', home_stage: c.home_stage || stages[0]?.id || '', assigned_driver_id: c.assigned_driver_id || '', status: c.status || 'Active' }); setShowForm(true) }

  async function handleSave(e) {
    e.preventDefault()
    let plate = form.plate_number.toUpperCase().replace(/\s/g, '')
    if (editingCar) {
      const { error } = await supabase.from('cars').update({ plate_number: plate, vehicle_type: form.vehicle_type, colour: form.colour, home_stage: form.home_stage, assigned_driver_id: form.assigned_driver_id || null, status: form.status }).eq('id', editingCar.id)
      if (error) return alert(error.message)
      alert(`${plate} updated ✅`)
    } else {
      const { error } = await supabase.from('cars').insert({ plate_number: plate, vehicle_type: form.vehicle_type, owner_name: 'Jummotta', colour: form.colour, home_stage: form.home_stage, assigned_driver_id: form.assigned_driver_id || null, status: form.status })
      if (error) return alert(error.message)
      alert(`${plate} added ✅`)
    }
    setShowForm(false); setEditingCar(null); onReload()
  }
  async function handleDelete(c) { if (!confirm(`Delete ${c.plate_number}?`)) return; await supabase.from('cars').delete().eq('id', c.id); onReload() }

  const filtered = cars.filter(c => {
    if (filter === 'active' && c.status !== 'Active') return false
    if (filter === 'inactive' && c.status === 'Active') return false
    if (filter === 'no-driver' && c.drivers?.full_name) return false
    if (search && !c.plate_number.toLowerCase().includes(search.toLowerCase()) && !c.drivers?.full_name?.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const active = cars.filter(c => c.status === 'Active').length
  const noDriver = cars.filter(c => !c.drivers?.full_name).length

  return (
    <div style={{ padding: '16px 12px', maxWidth: 920, margin: '0 auto', width: '100%', boxSizing: 'border-box' }}>
      <style>{`
        * { box-sizing: border-box; }
        /* ✅ FIX: iPhone forces input text white — override everywhere */
        input, select, textarea { color: #0F172A !important; -webkit-text-fill-color: #0F172A !important; background: white !important; -webkit-appearance: none; appearance: none; }
        input::placeholder { color: #94A3B8 !important; -webkit-text-fill-color: #94A3B8 !important; opacity: 1; }
        select option { color: #0F172A; background: white; }
        button { -webkit-appearance: none; appearance: none; }
      `}</style>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginBottom: 16 }}>
        <div style={{ background: '#0F172A', color: 'white', borderRadius: 18, padding: '16px', boxShadow: '0 8px 24px rgba(15,23,42,0.25)' }}>
          <div style={{ fontSize: 11, opacity: 0.7, letterSpacing: 1, fontWeight: 700 }}>TOTAL FLEET</div>
          <div style={{ fontSize: 32, fontWeight: 900, marginTop: 4 }}>{cars.length} <span style={{ fontSize: 14, fontWeight: 600, color: '#FACC15' }}>cars</span></div>
          <div style={{ fontSize: 12, opacity: 0.7 }}>Jummotta SACCO</div>
        </div>
        <div style={{ background: '#DCFCE7', borderRadius: 18, padding: '16px', border: '1px solid #BBF7D0' }}>
          <div style={{ fontSize: 11, color: '#166534', letterSpacing: 1, fontWeight: 700 }}>● ACTIVE</div>
          <div style={{ fontSize: 32, fontWeight: 900, color: '#14532D', marginTop: 4 }}>{active}</div>
          <div style={{ fontSize: 12, color: '#166534' }}>Ready to load</div>
        </div>
        <div style={{ background: noDriver > 0 ? '#FEE2E2' : '#F1F5F9', borderRadius: 18, padding: '16px', border: `1px solid ${noDriver > 0 ? '#FECACA' : '#E2E8F0'}` }}>
          <div style={{ fontSize: 11, color: noDriver > 0 ? '#991B1B' : '#64748B', letterSpacing: 1, fontWeight: 700 }}>⚠ NO DRIVER</div>
          <div style={{ fontSize: 32, fontWeight: 900, color: noDriver > 0 ? '#7F1D1D' : '#0F172A', marginTop: 4 }}>{noDriver}</div>
          <div style={{ fontSize: 12, color: noDriver > 0 ? '#991B1B' : '#64748B' }}>{noDriver > 0 ? 'Needs assignment' : 'All assigned ✓'}</div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, marginBottom: 12, flexWrap: 'wrap', width: '100%', boxSizing: 'border-box' }}>
        <div style={{ flex: '1 1 220px', minWidth: 0, position: 'relative' }}>
          <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', fontSize: 18 }}>🔍</span>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search plate or driver..." style={{ width: '100%', boxSizing: 'border-box', padding: '14px 14px 14px 44px', borderRadius: 14, border: '1px solid #E2E8F0', background: 'white', color: '#0F172A', WebkitTextFillColor: '#0F172A', fontSize: 15, outline: 'none', boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }} />
        </div>
        {isAdmin && <button onClick={startAdd} style={{ flex: '0 0 auto', padding: '14px 20px', background: '#FACC15', color: '#0F172A', WebkitTextFillColor: '#0F172A', WebkitAppearance: 'none', appearance: 'none', border: 'none', borderRadius: 14, fontWeight: 900, fontSize: 15, boxShadow: '0 4px 14px rgba(250,204,21,0.4)', whiteSpace: 'nowrap', cursor: 'pointer' }}>+ Add Car</button>}
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16, overflowX: 'auto', paddingBottom: 2 }}>
        {[
          { id: 'all', label: `All • ${cars.length}` },
          { id: 'active', label: `Active • ${active}` },
          { id: 'inactive', label: `Inactive • ${cars.length - active}` },
          { id: 'no-driver', label: `No Driver • ${noDriver}` },
        ].map(f => (
          <button key={f.id} onClick={() => setFilter(f.id)} style={{ padding: '8px 16px', borderRadius: 999, border: 'none', fontWeight: 800, fontSize: 13, whiteSpace: 'nowrap', background: filter === f.id ? '#0F172A' : 'white', color: filter === f.id ? 'white' : '#475569', WebkitTextFillColor: filter === f.id ? 'white' : '#475569', WebkitAppearance: 'none', appearance: 'none' }}>{f.label}</button>
        ))}
      </div>

      {showForm && isAdmin && (
        <form onSubmit={handleSave} style={{ background: 'white', borderRadius: 18, padding: 18, marginBottom: 16, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', display: 'flex', flexDirection: 'column', gap: 10, width: '100%', boxSizing: 'border-box' }}>
          <b style={{ fontSize: 17, color: '#0F172A' }}>{editingCar ? `✏ Edit ${editingCar.plate_number}` : '➕ New Car to Fleet'}</b>
          {/* ✅ All inputs now show text while adding/editing on phone */}
          <input value={form.plate_number} onChange={e => setForm({ ...form, plate_number: e.target.value })} placeholder="Plate e.g. KDJ123A" required style={INPUT_STYLE} />
          <select value={form.vehicle_type} onChange={e => setForm({ ...form, vehicle_type: e.target.value })} style={INPUT_STYLE}>
            <option value="8-seater">8-Seater (Most cars)</option>
            <option value="11-seater">11-Seater (Few cars)</option>
          </select>
          <input value={form.colour} onChange={e => setForm({ ...form, colour: e.target.value })} placeholder="Colour" style={INPUT_STYLE} />
          <select value={form.home_stage} onChange={e => setForm({ ...form, home_stage: e.target.value })} style={INPUT_STYLE}>
            {stages.map(s => <option key={s.id} value={s.id}>{s.name}{s.route ? ` • ${s.route}` : ''}</option>)}
          </select>
          <select value={form.assigned_driver_id} onChange={e => setForm({ ...form, assigned_driver_id: e.target.value })} style={INPUT_STYLE}><option value="">No Driver</option>{drivers.map(d => <option key={d.id} value={d.id}>{d.full_name}</option>)}</select>
          <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} style={INPUT_STYLE}><option>Active</option><option>Inactive</option></select>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="submit" style={{ flex: '1 1 140px', padding: 12, background: '#0F172A', color: 'white', WebkitTextFillColor: 'white', WebkitAppearance: 'none', appearance: 'none', border: 'none', borderRadius: 12, fontWeight: 800, cursor: 'pointer' }}>{editingCar ? 'Save Changes' : 'Save Car'}</button>
            <button type="button" onClick={() => setShowForm(false)} style={{ flex: '1 1 140px', padding: 12, background: '#E2E8F0', color: '#0F172A', WebkitTextFillColor: '#0F172A', WebkitAppearance: 'none', appearance: 'none', border: 'none', borderRadius: 12, fontWeight: 800, cursor: 'pointer' }}>Cancel</button>
          </div>
        </form>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {filtered.length === 0 && <div style={{ background: 'white', borderRadius: 16, padding: 32, textAlign: 'center', color: '#64748B' }}>No cars found. Try another search.</div>}
        {filtered.map(c => {
          const st = getStage(c.home_stage)
          const veh = VEHICLE[c.vehicle_type] || VEHICLE['8-seater']
          const isActive = c.status === 'Active'
          return (
            <div key={c.id} style={{ background: 'white', borderRadius: 20, overflow: 'hidden', boxShadow: '0 4px 18px rgba(15,23,42,0.07)', border: '1px solid #F1F5F9', opacity: isActive ? 1 : 0.75 }}>
              <div style={{ height: 4, background: isActive ? 'linear-gradient(90deg, #FACC15, #22C55E)' : '#CBD5E1' }}></div>
              <div style={{ display: 'flex', gap: 14, padding: '16px 14px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                <div style={{ width: 60, height: 60, borderRadius: 18, background: veh.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, flexShrink: 0, boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.04)' }}>
                  {veh.icon}
                </div>
                <div style={{ flex: '1 1 220px', minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 20, fontWeight: 900, letterSpacing: 0.5, background: '#0F172A', color: 'white', padding: '4px 12px', borderRadius: 10, wordBreak: 'break-all' }}>{c.plate_number}</span>
                    <span style={{ fontSize: 12, fontWeight: 800, padding: '4px 10px', borderRadius: 999, background: isActive ? '#DCFCE7' : '#FEE2E2', color: isActive ? '#14532D' : '#7F1D1D' }}>{isActive ? '● ACTIVE' : '● INACTIVE'}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                    <span style={{ fontSize: 12, fontWeight: 700, background: st.bg, color: st.text, padding: '5px 10px', borderRadius: 999 }}>● {st.label}</span>
                    <span style={{ fontSize: 12, fontWeight: 600, background: '#F8FAFC', border: '1px solid #E2E8F0', padding: '5px 10px', borderRadius: 999, color: '#0F172A' }}>{veh.label}</span>
                    <span style={{ fontSize: 12, fontWeight: 600, background: '#F8FAFC', border: '1px solid #E2E8F0', padding: '5px 10px', borderRadius: 999, color: '#0F172A' }}>🎨 {c.colour}</span>
                  </div>
                  <div style={{ marginTop: 10, fontSize: 13, color: '#64748B', wordBreak: 'break-all' }}>
                    QR Code: <span style={{ fontFamily: 'monospace', background: '#0F172A', color: '#FACC15', padding: '3px 8px', borderRadius: 6, fontSize: 12, fontWeight: 700 }}>JUMMOTTA-{c.plate_number}</span>
                  </div>
                  <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 10, background: c.drivers?.full_name ? '#F0FDF4' : '#FFF7ED', border: `1px solid ${c.drivers?.full_name ? '#BBF7D0' : '#FED7AA'}`, borderRadius: 12, padding: '10px 12px' }}>
                    <div style={{ width: 36, height: 36, borderRadius: '50%', background: c.drivers?.full_name ? '#0F172A' : '#F97316', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 14, flexShrink: 0 }}>
                      {c.drivers?.full_name ? c.drivers.full_name.split(' ').map(n => n[0]).join('').slice(0, 2) : '!'}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {c.drivers?.full_name ? (
                        <><div style={{ fontWeight: 800, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: '#0F172A' }}>{c.drivers.full_name}</div><div style={{ fontSize: 12, color: '#475569' }}>📞 {c.drivers.phone_number} • Driver</div></>
                      ) : (
                        <><div style={{ fontWeight: 800, fontSize: 14, color: '#9A3412' }}>No Driver Assigned</div><div style={{ fontSize: 12, color: '#9A3412' }}>Tap Edit to assign a driver</div></>
                      )}
                    </div>
                    {c.drivers?.full_name && <span style={{ fontSize: 11, background: 'white', padding: '4px 8px', borderRadius: 999, fontWeight: 800, color: '#166534', border: '1px solid #BBF7D0' }}>ASSIGNED ✓</span>}
                  </div>
                </div>
                {isAdmin && (
                  <div style={{ display: 'flex', flexDirection: 'row', gap: 8, flexShrink: 0, width: '100%' }}>
                    <button onClick={() => startEdit(c)} style={{ flex: 1, padding: '10px 16px', background: '#0F172A', color: 'white', WebkitTextFillColor: 'white', WebkitAppearance: 'none', appearance: 'none', border: 'none', borderRadius: 11, fontWeight: 800, fontSize: 13, boxShadow: '0 4px 12px rgba(15,23,42,0.2)', cursor: 'pointer' }}>✏ Edit</button>
                    <button onClick={() => handleDelete(c)} style={{ flex: 1, padding: '10px 16px', background: '#FFF1F2', color: '#BE123C', WebkitTextFillColor: '#BE123C', WebkitAppearance: 'none', appearance: 'none', border: 'none', borderRadius: 11, fontWeight: 800, fontSize: 13, cursor: 'pointer' }}>Delete</button>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}