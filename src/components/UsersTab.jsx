import { useEffect, useState } from 'react'
import { supabase } from '../utils/supabaseClient'

// ✅ FIX: Force dark text in ALL inputs — stops white-on-white while editing on phone
const INPUT_STYLE = { padding: 12, borderRadius: 10, border: '1px solid #E2E8F0', width: '100%', boxSizing: 'border-box', fontSize: 15, background: 'white', color: '#0F172A', WebkitTextFillColor: '#0F172A', WebkitAppearance: 'none', appearance: 'none', outline: 'none' }

const STAGE_COLORS = [
  { bg: '#FEF08A', text: '#713F12' },
  { bg: '#BFDBFE', text: '#1E3A8A' },
  { bg: '#E9D5FF', text: '#581C87' },
]

const AVATAR_COLORS = ['#FACC15', '#3B82F6', '#22C55E', '#A855F7', '#F97316', '#EC4899', '#14B8A6', '#EAB308']
function avatarColor(name) { let s = 0; for (let ch of name) s += ch.charCodeAt(0); return AVATAR_COLORS[s % AVATAR_COLORS.length] }

export default function UsersTab({ user, stages = [], onReload }) {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [form, setForm] = useState({ name: '', role: 'marshal', stage_id: stages[0]?.id || '', pin: '', phone: '', password: '' })

  async function loadUsers() {
    setLoading(true)
    const { data } = await supabase.from('users').select('*').order('created_at')
    setUsers(data || [])
    setLoading(false)
  }

  useEffect(() => { loadUsers() }, [])

  useEffect(() => {
    if (stages.length && !form.stage_id && !editing) {
      setForm(f => ({ ...f, stage_id: stages[0].id }))
    }
  }, [stages])

  function getStage(id) {
    const idx = stages.findIndex(s => s.id === id)
    if (idx >= 0) {
      const c = STAGE_COLORS[idx % STAGE_COLORS.length]
      return { label: stages[idx].name, bg: c.bg, text: c.text }
    }
    return { label: id || '—', bg: '#BBF7D0', text: '#14532D' }
  }

  function startAdd() {
    setEditing(null)
    setForm({ name: '', role: 'marshal', stage_id: stages[0]?.id || '', pin: '', phone: '', password: '' })
    setShowForm(true)
  }

  function startEdit(u) {
    setEditing(u)
    setForm({ name: u.name || '', role: u.role || 'marshal', stage_id: u.stage_id || u.stage || stages[0]?.id || '', pin: u.pin || '', phone: u.phone || '', password: u.password || '' })
    setShowForm(true)
  }

  async function handleSave(e) {
    e.preventDefault()
    if (!form.name.trim()) return alert('Enter name')
    if (form.role === 'marshal' && !form.pin.trim()) return alert('Marshal needs a PIN')
    if (form.role === 'admin' && (!form.phone.trim() || !form.password.trim())) return alert('Admin needs Phone + Password')

    const payload = {
      name: form.name.trim(),
      role: form.role,
      stage_id: form.role === 'marshal' ? form.stage_id : null,
      pin: form.role === 'marshal' ? form.pin.trim() : null,
      phone: form.role === 'admin' ? form.phone.trim() : null,
      password: form.role === 'admin' ? form.password.trim() : null,
      is_active: true,
    }

    let error
    if (editing) {
      const res = await supabase.from('users').update(payload).eq('id', editing.id)
      error = res.error
    } else {
      const res = await supabase.from('users').insert([payload])
      error = res.error
    }
    if (error) return alert('Error: ' + error.message)
    setShowForm(false)
    setEditing(null)
    await loadUsers()
    if (onReload) onReload()
    alert(editing ? 'User updated ✅' : 'User added ✅')
  }

  async function handleDelete(u) {
    if (u.id === user?.id) return alert('You cannot delete yourself')
    if (!confirm(`Delete ${u.name}? They will not be able to login.`)) return
    const { error } = await supabase.from('users').delete().eq('id', u.id)
    if (error) return alert('Error: ' + error.message)
    await loadUsers()
    if (onReload) onReload()
  }

  const filtered = users.filter(u => {
    if (filter === 'marshal' && u.role !== 'marshal') return false
    if (filter === 'admin' && u.role !== 'admin') return false
    if (search && !u.name.toLowerCase().includes(search.toLowerCase()) && !(u.phone || '').includes(search) && !(u.pin || '').includes(search)) return false
    return true
  })

  const marshals = users.filter(u => u.role === 'marshal').length
  const admins = users.filter(u => u.role === 'admin').length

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

      {/* TOP STATS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginBottom: 16 }}>
        <div style={{ background: '#0F172A', color: 'white', borderRadius: 18, padding: '16px', boxShadow: '0 8px 24px rgba(15,23,42,0.25)' }}>
          <div style={{ fontSize: 11, opacity: 0.7, letterSpacing: 1, fontWeight: 700 }}>TOTAL USERS</div>
          <div style={{ fontSize: 32, fontWeight: 900, marginTop: 4 }}>{users.length} <span style={{ fontSize: 14, fontWeight: 600, color: '#FACC15' }}>users</span></div>
          <div style={{ fontSize: 12, opacity: 0.7 }}>Jummotta SACCO</div>
        </div>
        <div style={{ background: '#DCFCE7', borderRadius: 18, padding: '16px', border: '1px solid #BBF7D0' }}>
          <div style={{ fontSize: 11, color: '#166534', letterSpacing: 1, fontWeight: 700 }}>● MARSHALS</div>
          <div style={{ fontSize: 32, fontWeight: 900, color: '#14532D', marginTop: 4 }}>{marshals}</div>
          <div style={{ fontSize: 12, color: '#166534' }}>Login with PIN</div>
        </div>
        <div style={{ background: '#EDE9FE', borderRadius: 18, padding: '16px', border: '1px solid #DDD6FE' }}>
          <div style={{ fontSize: 11, color: '#5B21B6', letterSpacing: 1, fontWeight: 700 }}>● ADMINS</div>
          <div style={{ fontSize: 32, fontWeight: 900, color: '#4C1D95', marginTop: 4 }}>{admins}</div>
          <div style={{ fontSize: 12, color: '#5B21B6' }}>Login with Phone + Password</div>
        </div>
      </div>

      {/* SEARCH + ADD */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 12, flexWrap: 'wrap', width: '100%', boxSizing: 'border-box' }}>
        <div style={{ flex: '1 1 220px', minWidth: 0, position: 'relative' }}>
          <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', fontSize: 18 }}>🔍</span>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, phone or PIN..." style={{ width: '100%', boxSizing: 'border-box', padding: '14px 14px 14px 44px', borderRadius: 14, border: '1px solid #E2E8F0', background: 'white', color: '#0F172A', WebkitTextFillColor: '#0F172A', fontSize: 15, outline: 'none', boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }} />
        </div>
        <button onClick={startAdd} style={{ flex: '0 0 auto', padding: '14px 20px', background: '#FACC15', color: '#0F172A', WebkitTextFillColor: '#0F172A', WebkitAppearance: 'none', appearance: 'none', border: 'none', borderRadius: 14, fontWeight: 900, fontSize: 15, boxShadow: '0 4px 14px rgba(250,204,21,0.4)', whiteSpace: 'nowrap', cursor: 'pointer' }}>+ Add User</button>
      </div>

      {/* FILTER PILLS */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, overflowX: 'auto', paddingBottom: 2 }}>
        {[
          { id: 'all', label: `All • ${users.length}` },
          { id: 'marshal', label: `Marshals • ${marshals}` },
          { id: 'admin', label: `Admins • ${admins}` },
        ].map(f => (
          <button key={f.id} onClick={() => setFilter(f.id)} style={{ padding: '8px 16px', borderRadius: 999, border: 'none', fontWeight: 800, fontSize: 13, whiteSpace: 'nowrap', background: filter === f.id ? '#0F172A' : 'white', color: filter === f.id ? 'white' : '#475569', WebkitTextFillColor: filter === f.id ? 'white' : '#475569', WebkitAppearance: 'none', appearance: 'none' }}>{f.label}</button>
        ))}
      </div>

      {showForm && (
        <form onSubmit={handleSave} style={{ background: 'white', borderRadius: 18, padding: 18, marginBottom: 16, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', display: 'flex', flexDirection: 'column', gap: 10, width: '100%', boxSizing: 'border-box' }}>
          <b style={{ fontSize: 17, color: '#0F172A' }}>{editing ? `✏ Edit ${editing.name}` : '➕ New User'}</b>
          {/* ✅ All inputs now show text while editing on phone */}
          <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Full Name — e.g. Juja - Mungetho Marshal" required style={INPUT_STYLE} />
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} style={{ ...INPUT_STYLE, flex: '1 1 140px' }}>
              <option value="marshal">Marshal — PIN login</option>
              <option value="admin">Admin — Phone + Password</option>
            </select>
            {form.role === 'marshal' && (
              <select value={form.stage_id} onChange={e => setForm({ ...form, stage_id: e.target.value })} style={{ ...INPUT_STYLE, flex: '1 1 140px' }}>
                {stages.map(s => <option key={s.id} value={s.id}>{s.name}{s.route ? ` • ${s.route}` : ''}</option>)}
              </select>
            )}
          </div>
          {form.role === 'marshal' ? (
            <input value={form.pin} onChange={e => setForm({ ...form, pin: e.target.value })} placeholder="PIN — e.g. 1111" required maxLength={4} inputMode="numeric" style={{ ...INPUT_STYLE, fontSize: 18, fontWeight: 700, letterSpacing: 4 }} />
          ) : (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="Phone — e.g. 0712345678" required style={{ ...INPUT_STYLE, flex: '1 1 140px' }} />
              <input value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="Password — e.g. 9999" required style={{ ...INPUT_STYLE, flex: '1 1 140px' }} />
            </div>
          )}
          <div style={{ fontSize: 12, color: '#64748B' }}>{form.role === 'marshal' ? 'Marshal will login with PIN only. Stage comes from DB.' : 'Admin can manage ALL stages. Login with Phone + Password.'}</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="submit" style={{ flex: '1 1 140px', padding: 12, background: '#0F172A', color: 'white', WebkitTextFillColor: 'white', WebkitAppearance: 'none', appearance: 'none', border: 'none', borderRadius: 12, fontWeight: 800, cursor: 'pointer' }}>{editing ? 'Save Changes' : 'Add User'}</button>
            <button type="button" onClick={() => setShowForm(false)} style={{ flex: '1 1 140px', padding: 12, background: '#E2E8F0', color: '#0F172A', WebkitTextFillColor: '#0F172A', WebkitAppearance: 'none', appearance: 'none', border: 'none', borderRadius: 12, fontWeight: 800, cursor: 'pointer' }}>Cancel</button>
          </div>
        </form>
      )}

      {/* ROWS */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {loading && <div style={{ background: 'white', borderRadius: 16, padding: 32, textAlign: 'center', color: '#64748B' }}>Loading users...</div>}
        {!loading && filtered.length === 0 && <div style={{ background: 'white', borderRadius: 16, padding: 32, textAlign: 'center', color: '#64748B' }}>No users found. Add your first user.</div>}
        {!loading && filtered.map(u => {
          const st = u.role === 'marshal' ? getStage(u.stage_id || u.stage) : null
          const isAdminUser = u.role === 'admin'
          const bg = avatarColor(u.name || 'U')
          return (
            <div key={u.id} style={{ background: 'white', borderRadius: 20, overflow: 'hidden', boxShadow: '0 4px 18px rgba(15,23,42,0.07)', border: '1px solid #F1F5F9' }}>
              <div style={{ height: 4, background: isAdminUser ? 'linear-gradient(90deg, #A855F7, #0F172A)' : 'linear-gradient(90deg, #FACC15, #22C55E)' }}></div>
              <div style={{ display: 'flex', gap: 14, padding: '16px 14px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                <div style={{ width: 60, height: 60, borderRadius: 18, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 20, color: '#0F172A', flexShrink: 0 }}>
                  {(u.name || 'U').split(' ').map(n => n[0]).join('').slice(0, 2)}
                </div>
                <div style={{ flex: '1 1 220px', minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 19, fontWeight: 900, color: '#0F172A', wordBreak: 'break-word' }}>{u.name}</span>
                    <span style={{ fontSize: 12, fontWeight: 800, padding: '4px 10px', borderRadius: 999, background: isAdminUser ? '#EDE9FE' : '#DCFCE7', color: isAdminUser ? '#4C1D95' : '#14532D' }}>{isAdminUser ? '● ADMIN' : '● MARSHAL'}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                    {isAdminUser ? (
                      <>
                        <span style={{ fontSize: 12, fontWeight: 600, background: '#F8FAFC', border: '1px solid #E2E8F0', padding: '5px 10px', borderRadius: 999, color: '#0F172A' }}>📞 {u.phone}</span>
                        <span style={{ fontSize: 12, fontWeight: 600, background: '#F8FAFC', border: '1px solid #E2E8F0', padding: '5px 10px', borderRadius: 999, color: '#0F172A' }}>🔑 Password: {u.password}</span>
                        <span style={{ fontSize: 12, fontWeight: 700, background: '#EDE9FE', color: '#4C1D95', padding: '5px 10px', borderRadius: 999 }}>All Stages</span>
                      </>
                    ) : (
                      <>
                        <span style={{ fontSize: 12, fontWeight: 700, background: st.bg, color: st.text, padding: '5px 10px', borderRadius: 999 }}>● {st.label}</span>
                        <span style={{ fontSize: 12, fontWeight: 600, background: '#F8FAFC', border: '1px solid #E2E8F0', padding: '5px 10px', borderRadius: 999, color: '#0F172A' }}>🔑 PIN: {u.pin}</span>
                      </>
                    )}
                  </div>
                  <div style={{ marginTop: 10, fontSize: 12, color: '#64748B' }}>
                    {isAdminUser ? 'Can edit Cars, Drivers, Users, all stages' : `Can only edit ${st.label} queue`}
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'row', gap: 8, flexShrink: 0, width: '100%' }}>
                  <button onClick={() => startEdit(u)} style={{ flex: 1, padding: '10px 16px', background: '#0F172A', color: 'white', WebkitTextFillColor: 'white', WebkitAppearance: 'none', appearance: 'none', border: 'none', borderRadius: 11, fontWeight: 800, fontSize: 13, cursor: 'pointer' }}>✏ Edit</button>
                  <button onClick={() => handleDelete(u)} style={{ flex: 1, padding: '10px 16px', background: '#FFF1F2', color: '#BE123C', WebkitTextFillColor: '#BE123C', WebkitAppearance: 'none', appearance: 'none', border: 'none', borderRadius: 11, fontWeight: 800, fontSize: 13, cursor: 'pointer' }}>Delete</button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
      <p style={{ textAlign: 'center', fontSize: 12, color: '#94A3B8', marginTop: 16 }}>Showing {filtered.length} of {users.length} users • Admin only • Marshals login with PIN</p>
    </div>
  )
}