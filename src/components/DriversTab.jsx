import { useState } from 'react'
import { supabase } from '../utils/supabaseClient'
import { normalizePhone } from '../utils/helpers'

const AVATAR_COLORS = ['#FACC15', '#3B82F6', '#22C55E', '#A855F7', '#F97316', '#EC4899', '#14B8A6', '#EAB308']
function avatarColor(name) { let s = 0; for (let ch of name) s += ch.charCodeAt(0); return AVATAR_COLORS[s % AVATAR_COLORS.length] }

const STATUS_STYLE = {
  'Active': { bg: '#DCFCE7', text: '#14532D', dot: '#16A34A', label: '● ACTIVE' },
  'Suspended': { bg: '#FEE2E2', text: '#7F1D1D', dot: '#DC2626', label: '● SUSPENDED' },
  'On Leave': { bg: '#FEF3C7', text: '#92400E', dot: '#D97706', label: '● ON LEAVE' },
}

// ✅ FIXED: inputs now visible on ALL screens — phone, tablet, desktop
// Before: white text on white bg = invisible typing
const INPUT_STYLE = {
  padding: 12, borderRadius: 10, border: '1px solid #E2E8F0',
  width: '100%', boxSizing: 'border-box', fontSize: 15,
  background: 'white', color: '#0F172A',
  WebkitTextFillColor: '#0F172A', WebkitAppearance: 'none', appearance: 'none',
  outline: 'none',
}

export default function DriversTab({ drivers, cars, user, stages = [], onReload }) {
  const [showForm, setShowForm] = useState(false)
  const [editingDriver, setEditingDriver] = useState(null)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [form, setForm] = useState({ full_name: '', phone_number: '', licence_number: '', status: 'Active' })
  const isAdmin = user?.role === 'admin'

  function startAdd() { setEditingDriver(null); setForm({ full_name: '', phone_number: '', licence_number: '', status: 'Active' }); setShowForm(true) }
  function startEdit(d) { setEditingDriver(d); setForm({ full_name: d.full_name, phone_number: d.phone_number, licence_number: d.licence_number || '', status: d.status || 'Active' }); setShowForm(true) }

  async function handleSave(e) {
    e.preventDefault()
    const phone = normalizePhone(form.phone_number)
    if (editingDriver) {
      const { error } = await supabase.from('drivers').update({ full_name: form.full_name, phone_number: phone, licence_number: form.licence_number, status: form.status }).eq('id', editingDriver.id)
      if (error) return alert(error.message)
      alert(`${form.full_name} updated ✅`)
    } else {
      const { error } = await supabase.from('drivers').insert({ full_name: form.full_name, phone_number: phone, licence_number: form.licence_number, sacco_name: 'Jummotta', status: form.status })
      if (error) return alert(error.message)
      alert(`${form.full_name} added ✅`)
    }
    setShowForm(false); setEditingDriver(null); onReload()
  }
  async function handleDelete(d) { if (!confirm(`Delete ${d.full_name}?`)) return; await supabase.from('drivers').delete().eq('id', d.id); onReload() }

  const filtered = drivers.filter(d => {
    const car = cars.find(c => c.assigned_driver_id === d.id)
    if (filter === 'active' && d.status !== 'Active') return false
    if (filter === 'suspended' && d.status !== 'Suspended') return false
    if (filter === 'unassigned' && car) return false
    if (search && !d.full_name.toLowerCase().includes(search.toLowerCase()) && !d.phone_number.includes(search) && !car?.plate_number.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const active = drivers.filter(d => d.status === 'Active').length
  const unassigned = drivers.filter(d => !cars.find(c => c.assigned_driver_id === d.id)).length

  return (
    <div style={{ padding: '16px 12px', maxWidth: 920, margin: '0 auto', width: '100%', boxSizing: 'border-box' }}>
      <style>{`
        * { box-sizing: border-box; }
        /* ✅ Forces visible text on ALL browsers / phones */
        input, select, textarea { color: #0F172A !important; -webkit-text-fill-color: #0F172A !important; background: white !important; -webkit-appearance: none; appearance: none; }
        input::placeholder { color: #94A3B8 !important; -webkit-text-fill-color: #94A3B8 !important; opacity: 1; }
        select option { color: #0F172A; background: white; }
        button { -webkit-appearance: none; appearance: none; }
        input:focus, select:focus { border-color: #0F172A !important; box-shadow: 0 0 0 2px rgba(15,23,42,0.12); }
      `}</style>

      {/* TOP STATS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginBottom: 16 }}>
        <div style={{ background: '#0F172A', color: 'white', borderRadius: 18, padding: '16px', boxShadow: '0 8px 24px rgba(15,23,42,0.25)' }}>
          <div style={{ fontSize: 11, opacity: 0.7, letterSpacing: 1, fontWeight: 700 }}>TOTAL DRIVERS</div>
          <div style={{ fontSize: 32, fontWeight: 900, marginTop: 4 }}>{drivers.length} <span style={{ fontSize: 14, fontWeight: 600, color: '#FACC15' }}>drivers</span></div>
          <div style={{ fontSize: 12, opacity: 0.7 }}>Jummotta SACCO</div>
        </div>
        <div style={{ background: '#DCFCE7', borderRadius: 18, padding: '16px', border: '1px solid #BBF7D0' }}>
          <div style={{ fontSize: 11, color: '#166534', letterSpacing: 1, fontWeight: 700 }}>● ACTIVE</div>
          <div style={{ fontSize: 32, fontWeight: 900, color: '#14532D', marginTop: 4 }}>{active}</div>
          <div style={{ fontSize: 12, color: '#166534' }}>Ready to drive</div>
        </div>
        <div style={{ background: unassigned > 0 ? '#FEE2E2' : '#F1F5F9', borderRadius: 18, padding: '16px', border: `1px solid ${unassigned > 0 ? '#FECACA' : '#E2E8F0'}` }}>
          <div style={{ fontSize: 11, color: unassigned > 0 ? '#991B1B' : '#64748B', letterSpacing: 1, fontWeight: 700 }}>⚠ NO CAR</div>
          <div style={{ fontSize: 32, fontWeight: 900, color: unassigned > 0 ? '#7F1D1D' : '#0F172A', marginTop: 4 }}>{unassigned}</div>
          <div style={{ fontSize: 12, color: unassigned > 0 ? '#991B1B' : '#64748B' }}>{unassigned > 0 ? 'Needs a car' : 'All assigned ✓'}</div>
        </div>
      </div>

      {/* SEARCH + ADD */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 12, flexWrap: 'wrap', width: '100%', boxSizing: 'border-box' }}>
        <div style={{ flex: '1 1 220px', minWidth: 0, position: 'relative' }}>
          <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', fontSize: 18 }}>🔍</span>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search driver, phone or plate..." style={{ width: '100%', boxSizing: 'border-box', padding: '14px 14px 14px 44px', borderRadius: 14, border: '1px solid #E2E8F0', background: 'white', color: '#0F172A', WebkitTextFillColor: '#0F172A', fontSize: 15, outline: 'none', boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }} />
        </div>
        {isAdmin && <button onClick={startAdd} style={{ flex: '0 0 auto', padding: '14px 20px', background: '#FACC15', color: '#0F172A', WebkitTextFillColor: '#0F172A', border: 'none', borderRadius: 14, fontWeight: 900, fontSize: 15, boxShadow: '0 4px 14px rgba(250,204,21,0.4)', whiteSpace: 'nowrap', cursor: 'pointer' }}>+ Add Driver</button>}
      </div>

      {/* FILTER PILLS */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, overflowX: 'auto', paddingBottom: 2 }}>
        {[
          { id: 'all', label: `All • ${drivers.length}` },
          { id: 'active', label: `Active • ${active}` },
          { id: 'suspended', label: `Suspended • ${drivers.filter(d => d.status === 'Suspended').length}` },
          { id: 'unassigned', label: `No Car • ${unassigned}` },
        ].map(f => (
          <button key={f.id} onClick={() => setFilter(f.id)} style={{ padding: '8px 16px', borderRadius: 999, border: 'none', fontWeight: 800, fontSize: 13, whiteSpace: 'nowrap', background: filter === f.id ? '#0F172A' : 'white', color: filter === f.id ? 'white' : '#475569', WebkitTextFillColor: filter === f.id ? 'white' : '#475569', boxShadow: '0 1px 6px rgba(0,0,0,0.06)' }}>{f.label}</button>
        ))}
      </div>

      {showForm && isAdmin && (
        <form onSubmit={handleSave} style={{ background: 'white', borderRadius: 18, padding: 18, marginBottom: 16, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', display: 'flex', flexDirection: 'column', gap: 10, width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
          <b style={{ fontSize: 17, color: '#0F172A' }}>{editingDriver ? `✏ Edit ${editingDriver.full_name}` : '➕ New Driver'}</b>
          {/* ✅ All inputs now use same visible style, work on phone + desktop */}
          <label style={{ fontSize: 12, fontWeight: 800, color: '#475569' }}>Full Name</label>
          <input value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} placeholder="Full Name e.g. John Kamau" required style={INPUT_STYLE} autoComplete="name" />
          <label style={{ fontSize: 12, fontWeight: 800, color: '#475569' }}>Phone</label>
          <input value={form.phone_number} onChange={e => setForm({ ...form, phone_number: e.target.value })} placeholder="Phone e.g. 0722123456" required style={INPUT_STYLE} type="tel" inputMode="tel" autoComplete="tel" />
          <label style={{ fontSize: 12, fontWeight: 800, color: '#475569' }}>Licence / ID Number</label>
          <input value={form.licence_number} onChange={e => setForm({ ...form, licence_number: e.target.value })} placeholder="Licence / ID Number" style={INPUT_STYLE} inputMode="text" />
          <label style={{ fontSize: 12, fontWeight: 800, color: '#475569' }}>Status</label>
          <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} style={INPUT_STYLE}><option>Active</option><option>Suspended</option><option>On Leave</option></select>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="submit" style={{ flex: '1 1 140px', padding: 12, background: '#0F172A', color: 'white', WebkitTextFillColor: 'white', border: 'none', borderRadius: 12, fontWeight: 800, cursor: 'pointer' }}>{editingDriver ? 'Save Changes' : 'Save Driver'}</button>
            <button type="button" onClick={() => setShowForm(false)} style={{ flex: '1 1 140px', padding: 12, background: '#E2E8F0', color: '#0F172A', WebkitTextFillColor: '#0F172A', border: 'none', borderRadius: 12, fontWeight: 800, cursor: 'pointer' }}>Cancel</button>
          </div>
        </form>
      )}

      {/* ROWS */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {filtered.length === 0 && <div style={{ background: 'white', borderRadius: 16, padding: 32, textAlign: 'center', color: '#64748B' }}>No drivers found. Try another search.</div>}
        {filtered.map(d => {
          const car = cars.find(c => c.assigned_driver_id === d.id)
          const st = STATUS_STYLE[d.status] || STATUS_STYLE['Active']
          const bg = avatarColor(d.full_name)
          const isActive = d.status === 'Active'
          return (
            <div key={d.id} style={{ background: 'white', borderRadius: 20, overflow: 'hidden', boxShadow: '0 4px 18px rgba(15,23,42,0.07)', border: '1px solid #F1F5F9', opacity: d.status === 'Suspended' ? 0.75 : 1 }}>
              <div style={{ height: 4, background: isActive ? 'linear-gradient(90deg, #FACC15, #22C55E)' : d.status === 'Suspended' ? '#EF4444' : '#FACC15' }}></div>
              <div style={{ display: 'flex', gap: 14, padding: '16px 14px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                <div style={{ width: 60, height: 60, borderRadius: 18, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 20, color: '#0F172A', flexShrink: 0, boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.05)' }}>
                  {d.full_name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                </div>

                <div style={{ flex: '1 1 220px', minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 19, fontWeight: 900, color: '#0F172A', wordBreak: 'break-word' }}>{d.full_name}</span>
                    <span style={{ fontSize: 12, fontWeight: 800, padding: '4px 10px', borderRadius: 999, background: st.bg, color: st.text }}>{st.label}</span>
                  </div>

                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, background: '#F8FAFC', border: '1px solid #E2E8F0', padding: '5px 10px', borderRadius: 999, color: '#0F172A' }}>📞 {d.phone_number}</span>
                    <span style={{ fontSize: 12, fontWeight: 600, background: '#F8FAFC', border: '1px solid #E2E8F0', padding: '5px 10px', borderRadius: 999, color: '#0F172A' }}>{d.licence_number ? `🪪 ${d.licence_number}` : '🪪 No licence saved'}</span>
                  </div>

                  <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 10, background: car ? '#0F172A' : '#FFF7ED', borderRadius: 12, padding: '10px 12px', color: car ? 'white' : '#9A3412' }}>
                    <span style={{ fontSize: 22 }}>{car ? '🚐' : '⚠'}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {car ? (
                        // ✅ REMOVED vehicle_type + home_stage — car has no fixed type/stage now
                        <><div style={{ fontWeight: 800, fontSize: 14 }}>{car.plate_number}</div><div style={{ fontSize: 12, opacity: 0.7 }}>{car.colour} • All Stages — Goes where scanned</div></>
                      ) : (
                        <><div style={{ fontWeight: 800, fontSize: 14 }}>No Car Assigned</div><div style={{ fontSize: 12, opacity: 0.8 }}>Go to Cars → Edit → assign this driver</div></>
                      )}
                    </div>
                    {car && <span style={{ fontSize: 11, background: '#FACC15', color: '#0F172A', padding: '4px 8px', borderRadius: 999, fontWeight: 900, whiteSpace: 'nowrap' }}>ASSIGNED ✓</span>}
                  </div>
                </div>

                {isAdmin && (
                  <div style={{ display: 'flex', flexDirection: 'row', gap: 8, flexShrink: 0, width: '100%' }}>
                    <button onClick={() => startEdit(d)} style={{ flex: 1, padding: '10px 16px', background: '#0F172A', color: 'white', WebkitTextFillColor: 'white', border: 'none', borderRadius: 11, fontWeight: 800, fontSize: 13, boxShadow: '0 4px 12px rgba(15,23,42,0.2)', cursor: 'pointer' }}>✏ Edit</button>
                    <button onClick={() => handleDelete(d)} style={{ flex: 1, padding: '10px 16px', background: '#FFF1F2', color: '#BE123C', WebkitTextFillColor: '#BE123C', border: 'none', borderRadius: 11, fontWeight: 800, fontSize: 13, cursor: 'pointer' }}>Delete</button>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
      <p style={{ textAlign: 'center', fontSize: 12, color: '#94A3B8', marginTop: 16 }}>Showing {filtered.length} of {drivers.length} drivers • Tap Edit to change phone, licence or status</p>
    </div>
  )
}