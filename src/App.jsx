import { useEffect, useState } from 'react'
import { supabase } from './utils/supabaseClient'
import Login from './components/Login'
import Header from './components/Header'
import QueueTab from './components/QueueTab'
import CarsTab from './components/CarsTab'
import DriversTab from './components/DriversTab'
import UsersTab from './components/UsersTab'
import ReportsTab from './components/ReportsTab'
import QRCodesTab from './components/QRCodesTab'

export default function App() {
  const [user, setUser] = useState(null)
  const [tab, setTab] = useState('queue')
  const [stage, setStage] = useState('')
  const [stages, setStages] = useState([])
  const [cars, setCars] = useState([])
  const [drivers, setDrivers] = useState([])
  const [queue, setQueue] = useState([])
  const [loadedToday, setLoadedToday] = useState([])

  const myStageId = user?.stage_id || user?.stage
  const isLoggedIn = !!user
  const isMyStage = !user ? false : user.role === 'admin' ? true : myStageId === stage
  const currentStage = stages.find(s => s.id === stage) || { id: stage, name: stage || 'Loading...', route: '' }

  async function loadAll() {
    const { data: stagesData } = await supabase.from('stages').select('*').order('name')
    if (stagesData?.length) {
      setStages(stagesData)
      if (!stage) setStage(stagesData[0].id)
    }
    const { data: carsData } = await supabase.from('cars').select('*, drivers:assigned_driver_id(full_name, phone_number)').order('plate_number')
    const { data: driversData } = await supabase.from('drivers').select('*').order('full_name')
    if (!stage) {
      setCars(carsData || []); setDrivers(driversData || []); setQueue([]); setLoadedToday([])
      return
    }
    const { data: qData } = await supabase.from('queue_entries').select('*, cars:car_id(plate_number), drivers:driver_id(full_name, phone_number)').eq('stage_id', stage).in('status', ['Waiting', 'On Hold']).order('arrival_time')
    const { data: loadedData } = await supabase.from('queue_entries').select('*, cars:car_id(plate_number), drivers:driver_id(full_name)').eq('stage_id', stage).eq('status', 'Loaded').order('loaded_at', { ascending: false }).limit(10)
    setCars(carsData || []); setDrivers(driversData || []); setQueue(qData || []); setLoadedToday(loadedData || [])
  }

  useEffect(() => { if (user) loadAll() }, [stage, user])
  useEffect(() => {
    if (!user) return
    const ch = supabase.channel('q').on('postgres_changes', { event: '*', schema: 'public', table: 'queue_entries' }, () => loadAll()).subscribe()
    return () => supabase.removeChannel(ch)
  }, [stage, user])

  function handleLogout() {
    setUser(null)
    setQueue([]); setCars([]); setDrivers([]); setLoadedToday([])
    setTab('queue')
    setStage('')
  }

  if (!user) return <Login onLogin={(u) => { setUser(u); if (u.role === 'marshal') setStage(u.stage_id || u.stage) }} />

  return (
    <div style={{ fontFamily: 'Inter, sans-serif', background: '#F1F5F9', minHeight: '100vh' }}>
      <Header user={user} stage={stage} setStage={setStage} stages={stages} onLogout={handleLogout} />
      <div style={{ padding: '0 12px 8px', fontSize: 13, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        {isMyStage
          ? <span style={{ background: '#DCFCE7', padding: '4px 10px', borderRadius: 20, fontWeight: 'bold' }}>✅ {user.role === 'admin' ? 'ADMIN - You can edit ALL stages' : 'MY STAGE - You can edit'}</span>
          : <span style={{ background: '#E2E8F0', padding: '4px 10px', borderRadius: 20, fontWeight: 'bold' }}>👁 VIEW ONLY - Assigned to {myStageId}</span>}
        <span style={{ color: '#64748B' }}>Logged in as <b style={{ color: '#0F172A' }}>{user.name}</b> • Queue = Temporary | Cars + Drivers = Permanent</span>
      </div>
      <div style={{ display: 'flex', gap: 8, padding: '0 12px', overflowX: 'auto' }}>
        {/* ✅ FIX: Added 'qr' for admin */}
        {['queue', 'cars', 'drivers', 'reports', ...(user.role === 'admin' ? ['users', 'qr'] : [])].map(t => (
          <button key={t} onClick={() => setTab(t)} style={{ padding: '10px 18px', borderRadius: 20, border: 'none', cursor: 'pointer', background: tab === t ? '#0F172A' : 'white', color: tab === t ? 'white' : 'black', textTransform: 'capitalize', fontWeight: 'bold', whiteSpace: 'nowrap' }}>{t === 'users' ? 'Users / PINs' : t === 'reports' ? '📊 Report' : t === 'qr' ? '📷 QR Codes' : t} {t === 'queue' ? `(${queue.length})` : t === 'cars' ? `(${cars.length})` : t === 'drivers' ? `(${drivers.length})` : ''}</button>
        ))}
      </div>
      {tab === 'queue' && <QueueTab queue={queue} loadedToday={loadedToday} cars={cars} stage={stage} currentStage={currentStage} isMyStage={isMyStage} isLoggedIn={isLoggedIn} user={user} onReload={loadAll} />}
      {tab === 'cars' && <CarsTab cars={cars} drivers={drivers} user={user} stages={stages} onReload={loadAll} />}
      {tab === 'drivers' && <DriversTab drivers={drivers} cars={cars} user={user} stages={stages} onReload={loadAll} />}
      {tab === 'reports' && <ReportsTab stages={stages} user={user} />}
      {tab === 'users' && user.role === 'admin' && <UsersTab user={user} stages={stages} onReload={loadAll} />}
      {/* ✅ NEW: QR Codes tab — Admin only, gets cars from App state */}
      {tab === 'qr' && user.role === 'admin' && <QRCodesTab cars={cars} />}
      <div style={{ textAlign: 'center', fontSize: 12, color: '#94A3B8', padding: 20 }}>© Jummotta SACCO - StageMarshal</div>
    </div>
  )
}