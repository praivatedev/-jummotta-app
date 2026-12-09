import { useState } from 'react'
import { supabase } from '../utils/supabaseClient'

export default function Login({ onLogin }) {
  const [loginType, setLoginType] = useState('marshal')
  const [pin, setPin] = useState('')
  const [adminPhone, setAdminPhone] = useState('')
  const [adminPass, setAdminPass] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin() {
    if (loading) return

    // ✅ OFFLINE LOGIN: No internet → use saved login on this phone
    if (!navigator.onLine) {
      const saved = localStorage.getItem('jummotta_user')
      if (!saved) return alert('No internet + No saved login.\nConnect once with internet first, then you can login offline.')
      const savedUser = JSON.parse(saved)
      if (loginType === 'marshal' && savedUser.pin === pin) {
        return onLogin(savedUser)
      }
      if (loginType === 'admin' && savedUser.phone === adminPhone.trim() && savedUser.password === adminPass) {
        return onLogin(savedUser)
      }
      return alert('Offline: PIN / Phone does not match saved login on this phone.')
    }

    if (loginType === 'marshal') {
      if (pin.length !== 4) return alert('Enter 4-digit PIN')
      setLoading(true)
      const { data, error } = await supabase.from('users').select('*').eq('role', 'marshal').eq('pin', pin).eq('is_active', true).maybeSingle()
      setLoading(false)
      if (error || !data) return alert('Wrong PIN. Ask Admin to check Users / PINs tab. He can change your PIN there.')
      // ✅ SAVE LOGIN ON PHONE FOR OFFLINE
      const savedUser = { ...data, stage: data.stage_id }
      localStorage.setItem('jummotta_user', JSON.stringify(savedUser))
      localStorage.setItem('jummotta_last_login', new Date().toISOString())
      onLogin(savedUser)
    } else {
      if (!adminPhone || !adminPass) return alert('Enter Phone + Password')
      setLoading(true)
      const { data, error } = await supabase.from('users').select('*').eq('role', 'admin').eq('phone', adminPhone.trim()).eq('password', adminPass).eq('is_active', true).maybeSingle()
      setLoading(false)
      if (error || !data) return alert('Wrong Phone / Password. Ask Admin to check Users tab.')
      // ✅ SAVE LOGIN ON PHONE FOR OFFLINE
      const savedUser = { ...data, stage: 'all' }
      localStorage.setItem('jummotta_user', JSON.stringify(savedUser))
      localStorage.setItem('jummotta_last_login', new Date().toISOString())
      onLogin(savedUser)
    }
  }

  function addDigit(d) { if (pin.length < 4) setPin(pin + d) }
  function clearPin() { setPin('') }

  const stageFromPin = pin.length === 4 ? 'Checking PIN... tap LOGIN →' : pin.length > 0 ? 'Enter 4-digit PIN' : ''

  return (
    <div style={{ minHeight: '100dvh', background: '#0F172A', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px 12px', position: 'relative', overflow: 'hidden', boxSizing: 'border-box' }}>
      <style>{`
        * { box-sizing: border-box; }
        .login-wrap { width: 100%; max-width: 420px; }
        .login-title { font-size: clamp(24px, 7vw, 32px); letter-spacing: clamp(1px, 1vw, 3px); }
        .login-card { padding: clamp(14px, 4vw, 22px) !important; }
        .pin-dot { width: clamp(44px, 14vw, 54px); height: clamp(48px, 15vw, 58px); }
        .keypad-btn {
          padding: clamp(12px, 3.5vw, 15px) !important;
          font-size: clamp(20px, 5.5vw, 22px) !important;
          color: #0F172A !important;
          background: #FFFFFF !important;
          -webkit-text-fill-color: #0F172A !important;
          -webkit-appearance: none !important;
          appearance: none !important;
        }
        @media (max-width: 380px) {
          .login-logo { width: 64px !important; height: 64px !important; font-size: 32px !important; }
          .login-subtitle { font-size: 12px !important; }
          .login-stats span { font-size: 11px !important; padding: 5px 10px !important; }
          .login-toggle button { padding: 10px 6px !important; font-size: 13px !important; }
        }
        @media (max-height: 700px) {
          .login-logo { width: 60px !important; height: 60px !important; font-size: 30px !important; }
          .login-header { margin-bottom: 12px !important; }
          .login-stats { margin-bottom: 12px !important; }
        }
      `}</style>

      <div style={{ position: 'absolute', top: -80, left: '50%', transform: 'translateX(-50%)', width: 'min(420px, 90vw)', height: 420, background: 'radial-gradient(circle, rgba(250,204,21,0.35) 0%, rgba(250,204,21,0) 70%)', borderRadius: '50%', pointerEvents: 'none' }}></div>
      <div style={{ position: 'absolute', bottom: -100, right: -80, width: 300, height: 300, background: 'radial-gradient(circle, rgba(34,197,94,0.25) 0%, rgba(34,197,94,0) 70%)', borderRadius: '50%', pointerEvents: 'none' }}></div>

      <div className="login-wrap" style={{ position: 'relative', width: '100%', maxWidth: 420 }}>
        <div className="login-header" style={{ textAlign: 'center', marginBottom: 20 }}>
          <div className="login-logo" style={{ width: 76, height: 76, borderRadius: 22, background: '#FACC15', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 38, fontWeight: 900, color: '#0F172A', margin: '0 auto', boxShadow: '0 12px 30px rgba(250,204,21,0.5)', transform: 'rotate(-3deg)' }}>J</div>
          <h1 className="login-title" style={{ margin: '16px 0 0', color: 'white', fontWeight: 900 }}>JUMMOTTA</h1>
          <div style={{ color: '#FACC15', fontWeight: 800, letterSpacing: 2, fontSize: 14, marginTop: 2 }}>★ STAGEMARSHAL ★</div>
          <p className="login-subtitle" style={{ margin: '8px 0 0', color: 'rgba(255,255,255,0.65)', fontSize: 13, lineHeight: 1.5 }}>Jummotta SACCO • Stage Queue Manager<br />Cars load in order. No fighting. No confusion.</p>
        </div>

        <div className="login-stats" style={{ display: 'flex', gap: 8, justifyContent: 'center', marginBottom: 18, flexWrap: 'wrap' }}>
          <span style={{ background: 'rgba(255,255,255,0.10)', border: '1px solid rgba(255,255,255,0.15)', color: 'white', padding: '6px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>🟡 3 Stages</span>
          <span style={{ background: 'rgba(255,255,255,0.10)', border: '1px solid rgba(255,255,255,0.15)', color: 'white', padding: '6px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>✅ Auto SMS</span>
          <span style={{ background: 'rgba(255,255,255,0.10)', border: '1px solid rgba(255,255,255,0.15)', color: 'white', padding: '6px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>📷 QR Scan</span>
        </div>

        <div className="login-card" style={{ background: 'white', borderRadius: 24, padding: 22, boxShadow: '0 20px 50px rgba(0,0,0,0.4)', width: '100%', boxSizing: 'border-box' }}>
          {!navigator.onLine && <div style={{ background: '#FEF3C7', border: '1px solid #FDE68A', borderRadius: 10, padding: '8px 10px', fontSize: 12, color: '#92400E', fontWeight: 700, textAlign: 'center', marginBottom: 12 }}>⚠️ OFFLINE — Using saved login on this phone</div>}
          <div className="login-toggle" style={{ display: 'flex', gap: 6, background: '#F1F5F9', padding: 5, borderRadius: 14, marginBottom: 18, width: '100%', boxSizing: 'border-box' }}>
            <button type="button" onClick={() => setLoginType('marshal')} style={{ flex: 1, minWidth: 0, padding: 12, borderRadius: 10, border: 'none', background: loginType === 'marshal' ? '#0F172A' : 'transparent', color: loginType === 'marshal' ? 'white' : '#475569', fontWeight: 800, fontSize: 14, cursor: 'pointer', boxShadow: loginType === 'marshal' ? '0 4px 12px rgba(15,23,42,0.3)' : 'none', whiteSpace: 'nowrap' }}>👮 Marshal • PIN</button>
            <button type="button" onClick={() => setLoginType('admin')} style={{ flex: 1, minWidth: 0, padding: 12, borderRadius: 10, border: 'none', background: loginType === 'admin' ? '#0F172A' : 'transparent', color: loginType === 'admin' ? 'white' : '#475569', fontWeight: 800, fontSize: 14, cursor: 'pointer', boxShadow: loginType === 'admin' ? '0 4px 12px rgba(15,23,42,0.3)' : 'none', whiteSpace: 'nowrap' }}>🛡 Admin • Phone</button>
          </div>

          {loginType === 'marshal' ? (
            <div style={{ width: '100%', boxSizing: 'border-box' }}>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 'clamp(8px, 3vw, 12px)', margin: '6px 0 8px', width: '100%' }}>
                {[0, 1, 2, 3].map(i => (
                  <div key={i} className="pin-dot" style={{ height: 58, borderRadius: 14, background: pin.length > i ? '#0F172A' : '#F8FAFC', border: `2px solid ${pin.length > i ? '#0F172A' : '#E2E8F0'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, fontWeight: 900, color: 'white', transition: 'all 0.15s', flexShrink: 0 }}>
                    {pin.length > i ? '●' : <span style={{ color: '#CBD5E1', fontSize: 20 }}>•</span>}
                  </div>
                ))}
              </div>
              <div style={{ textAlign: 'center', minHeight: 20, fontSize: 13, fontWeight: 800, color: '#166534' }}>{stageFromPin}</div>
              <div style={{ textAlign: 'center', fontSize: 12, color: '#64748B', margin: '4px 0 12px', lineHeight: 1.6, wordBreak: 'break-word' }}>Juja - Mungetho <b style={{ color: '#0F172A' }}>1111</b><br />Weteithie - Nyasava <b style={{ color: '#0F172A' }}>2222</b> • Juja Chemichemi <b style={{ color: '#0F172A' }}>3333</b></div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, width: '100%' }}>
                {['1','2','3','4','5','6','7','8','9'].map(n => (
                  <button key={n} type="button" onClick={() => addDigit(n)} className="keypad-btn" style={{ padding: 15, borderRadius: 14, border: '1px solid #E2E8F0', background: 'white', fontSize: 22, fontWeight: 900, color: '#0F172A', cursor: 'pointer', minWidth: 0, touchAction: 'manipulation' }}>{n}</button>
                ))}
                <button type="button" onClick={clearPin} className="keypad-btn" style={{ padding: 15, borderRadius: 14, border: '1px solid #FECACA', background: '#FEF2F2', fontSize: 14, fontWeight: 800, color: '#991B1B', cursor: 'pointer', minWidth: 0, touchAction: 'manipulation' }}>Clear</button>
                <button type="button" onClick={() => addDigit('0')} className="keypad-btn" style={{ padding: 15, borderRadius: 14, border: '1px solid #E2E8F0', background: 'white', fontSize: 22, fontWeight: 900, color: '#0F172A', cursor: 'pointer', minWidth: 0, touchAction: 'manipulation' }}>0</button>
                <button type="button" onClick={() => setPin(pin.slice(0, -1))} className="keypad-btn" style={{ padding: 15, borderRadius: 14, border: '1px solid #E2E8F0', background: '#F8FAFC', fontSize: 18, fontWeight: 800, color: '#0F172A', cursor: 'pointer', minWidth: 0, touchAction: 'manipulation' }}>⌫</button>
              </div>
              <input value={pin} onChange={e => setPin(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))} onKeyDown={e => { if (e.key === 'Enter') handleLogin() }} placeholder="Or type PIN on keyboard" style={{ width: '100%', boxSizing: 'border-box', marginTop: 12, padding: 10, borderRadius: 10, border: '1px solid #E2E8F0', textAlign: 'center', fontSize: 13, color: '#64748B' }} />
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%', boxSizing: 'border-box' }}>
              <label style={{ fontSize: 13, fontWeight: 700, color: '#0F172A' }}>Phone Number</label>
              <input value={adminPhone} onChange={e => setAdminPhone(e.target.value)} placeholder="📞 0722123456" style={{ width: '100%', boxSizing: 'border-box', padding: 14, borderRadius: 12, border: '1px solid #E2E8F0', fontSize: 15, outline: 'none', color: '#0F172A' }} />
              <label style={{ fontSize: 13, fontWeight: 700, color: '#0F172A' }}>Password</label>
              <input value={adminPass} onChange={e => setAdminPass(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') handleLogin() }} placeholder="🔒 Password" type="password" style={{ width: '100%', boxSizing: 'border-box', padding: 14, borderRadius: 12, border: '1px solid #E2E8F0', fontSize: 15, outline: 'none', color: '#0F172A' }} />
              <div style={{ background: '#FEF3C7', border: '1px solid #FDE68A', borderRadius: 10, padding: '10px 12px', fontSize: 12, color: '#92400E', lineHeight: 1.5 }}>💡 Admin login is now from Users table. Ask Admin if you forgot password — he can change it in Users / PINs tab.</div>
            </div>
          )}
          <button type="button" onClick={handleLogin} disabled={loading} style={{ width: '100%', boxSizing: 'border-box', padding: 16, marginTop: 16, background: '#FACC15', border: 'none', borderRadius: 14, fontWeight: 900, fontSize: 17, color: '#0F172A', cursor: 'pointer', boxShadow: '0 6px 18px rgba(250,204,21,0.4)' }}>{loading ? 'Checking...' : 'LOGIN →'}</button>
          <p style={{ fontSize: 11, textAlign: 'center', color: '#94A3B8', margin: '14px 0 0', lineHeight: 1.5 }}>Queue = Temporary • Cars + Drivers = Permanent<br />© Jummotta SACCO • Made for Marshals</p>
        </div>
      </div>
    </div>
  )
}