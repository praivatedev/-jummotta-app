import { useState } from 'react'
import { supabase } from '../utils/supabaseClient'
import { waitingTime, normalizePlate } from '../utils/helpers'
import QRScanner from './QRScanner'

export default function QueueTab({ queue, loadedToday, cars, stage, currentStage, isMyStage, isLoggedIn, user, onReload }) {
  const [search, setSearch] = useState('')
  const [qrCode, setQrCode] = useState('')
  const [showScanner, setShowScanner] = useState(false)
  const [adding, setAdding] = useState(false)
  const isAdmin = user?.role === 'admin'

  const waitingQueue = queue.filter(q => q.status === 'Waiting' || q.status === 'On Hold')
  const holdCount = waitingQueue.filter(q => q.status === 'On Hold').length
  const nextToLoad = waitingQueue.find(q => q.status !== 'On Hold')

  function canAct() {
    if (!user || !isLoggedIn) {
      alert('Please login first.\nMarshal: PIN 1111 / 2222 / 3333\nAdmin: Phone + Password 9999')
      return false
    }
    if (!isMyStage) {
      if (isAdmin) return true
      alert('View Only - This is not your stage.\nYou are: ' + user?.stage + ' Marshal\nViewing: ' + stage)
      return false
    }
    return true
  }

  function getLocalQueue() {
    try { return JSON.parse(localStorage.getItem(`queue_${stage}`) || '[]') } catch { return [] }
  }
  function saveLocalQueue(q) {
    localStorage.setItem(`queue_${stage}`, JSON.stringify(q))
  }
  function addPending(action) {
    const pending = JSON.parse(localStorage.getItem('pending_queue') || '[]')
    pending.push({ ...action, stage_id: stage, created_at: new Date().toISOString() })
    localStorage.setItem('pending_queue', JSON.stringify(pending))
  }

  async function addToQueue(carOrPlate) {
    if (!canAct()) return
    if (adding) return
    let car = typeof carOrPlate === 'string' ? cars.find(c => c.plate_number.replace(/\s/g, '') === normalizePlate(carOrPlate)) : carOrPlate
    if (!car) {
      const plate = normalizePlate(typeof carOrPlate === 'string' ? carOrPlate : carOrPlate?.plate_number || '')
      return alert(`QR ${plate} not found in Jummotta Fleet. Ask Admin to add it in Cars.`)
    }
    if (queue.find(q => q.car_id === car.id)) return alert(`${car.plate_number} already in queue`)
    if (!navigator.onLine) {
      const localEntry = {
        id: `temp-${Date.now()}`,
        car_id: car.id,
        driver_id: car.assigned_driver_id || null,
        stage_id: stage,
        status: 'Waiting',
        arrival_time: new Date().toISOString(),
        cars: { plate_number: car.plate_number },
        drivers: car.drivers || { full_name: car.driver_name || 'No Driver', phone_number: '' },
        _offline: true,
      }
      const updated = [...getLocalQueue(), localEntry]
      saveLocalQueue(updated)
      addPending({ type: 'add', plate: car.plate_number, car_id: car.id })
      alert(`⚠️ OFFLINE — ${car.plate_number} added on this phone at #${updated.length}.\nIt will sync to all phones when internet returns.`)
      setSearch(''); setQrCode(''); onReload()
      return
    }
    setAdding(true)
    let lat = null, lng = null, acc = null
    try {
      const pos = await new Promise((res, rej) => {
        if (!navigator.geolocation) return rej('no gps')
        navigator.geolocation.getCurrentPosition(res, rej, { timeout: 2000, maximumAge: 60000 })
      })
      lat = pos.coords.latitude; lng = pos.coords.longitude; acc = pos.coords.accuracy
    } catch (e) {}
    const { data, error } = await supabase.rpc('add_to_queue', { p_code: car.plate_number, p_stage: stage, p_lat: lat, p_lng: lng, p_acc: acc })
    setAdding(false)
    if (error) return alert('Error: ' + error.message)
    if (!data?.ok) return alert(data?.message || 'Could not add car')
    alert(data.message)
    setSearch(''); setQrCode(''); onReload()
  }

  function addByQR() {
    if (!canAct()) return
    const plate = normalizePlate(qrCode)
    if (!plate) return alert('Type QR e.g. JUMMOTTA-KDJ123A')
    addToQueue(plate)
  }

  async function loadCar(entry) {
    if (!canAct()) return
    if (entry.status === 'On Hold') {
      const next = waitingQueue.find(q => q.status !== 'On Hold')
      if (!next) return alert(`⏸ ${entry.cars?.plate_number} is On Hold. No other car ready to load. Wait for driver to come back.`)
      if (!confirm(`⏸ ${entry.cars?.plate_number} is On Hold (${entry.hold_reason || 'Driver not here'}).\nSkip him and load #${waitingQueue.indexOf(next) + 1} ${next.cars?.plate_number} instead?`)) return
      entry = next
    }
    if (!navigator.onLine) {
      const updated = getLocalQueue().filter(q => q.id !== entry.id)
      saveLocalQueue(updated)
      const loaded = JSON.parse(localStorage.getItem(`loaded_${stage}`) || '[]')
      loaded.unshift({ ...entry, status: 'Loaded', loaded_at: new Date().toISOString() })
      localStorage.setItem(`loaded_${stage}`, JSON.stringify(loaded))
      addPending({ type: 'load', queue_id: entry.id, plate: entry.cars?.plate_number })
      alert(`⚠️ OFFLINE — ${entry.cars?.plate_number} loaded on this phone.\nWill sync when internet returns.`)
      onReload()
      return
    }
    let { error } = await supabase.from('queue_entries').update({ status: 'Loaded', loaded_at: new Date().toISOString() }).eq('id', entry.id)
    if (error) {
      const { error: e2 } = await supabase.from('queue_entries').update({ status: 'Loaded' }).eq('id', entry.id)
      if (e2) return alert('Load failed: ' + e2.message)
    }
    onReload()
  }

  async function removeCar(entry) {
    if (!canAct()) return
    if (!confirm(`Remove ${entry.cars?.plate_number}? It will stay in Fleet.`)) return
    if (!navigator.onLine) {
      saveLocalQueue(getLocalQueue().filter(q => q.id !== entry.id))
      addPending({ type: 'remove', queue_id: entry.id, plate: entry.cars?.plate_number })
      alert(`⚠️ OFFLINE — ${entry.cars?.plate_number} removed on this phone. Will sync later.`)
      onReload()
      return
    }
    const { error } = await supabase.from('queue_entries').update({ status: 'Removed' }).eq('id', entry.id)
    if (error) return alert('Remove failed: ' + error.message)
    onReload()
  }

  async function holdCar(entry) {
    if (!canAct()) return
    if (entry.status === 'On Hold') return alert('Already On Hold')
    const pos = waitingQueue.indexOf(entry) + 1
    const reason = prompt(`Hold ${entry.cars?.plate_number} at #${pos}? He will STAY at #${pos}, not go to end.\nWhy? (e.g. Driver not here, Puncture, Fuel)`, 'Driver not at stage')
    if (reason === null) return
    if (!navigator.onLine) {
      const updated = getLocalQueue().map(q => q.id === entry.id ? { ...q, status: 'On Hold', hold_reason: reason } : q)
      saveLocalQueue(updated)
      addPending({ type: 'hold', queue_id: entry.id, plate: entry.cars?.plate_number, reason })
      alert(`⚠️ OFFLINE — ${entry.cars?.plate_number} held at #${pos} on this phone. Will sync later.`)
      onReload()
      return
    }
    let { error } = await supabase.from('queue_entries').update({ status: 'On Hold', hold_reason: reason }).eq('id', entry.id)
    if (error) {
      const { error: e2 } = await supabase.from('queue_entries').update({ status: 'On Hold' }).eq('id', entry.id)
      if (e2) return alert('Hold failed: ' + e2.message)
    }
    alert(`⏸ ${entry.cars?.plate_number} held at #${pos}. He keeps his position. When he comes back, tap Resume.`)
    onReload()
  }

  async function unholdCar(entry) {
    if (!canAct()) return
    const pos = waitingQueue.indexOf(entry) + 1
    if (!navigator.onLine) {
      const updated = getLocalQueue().map(q => q.id === entry.id ? { ...q, status: 'Waiting', hold_reason: null } : q)
      saveLocalQueue(updated)
      addPending({ type: 'unhold', queue_id: entry.id, plate: entry.cars?.plate_number })
      alert(`⚠️ OFFLINE — ${entry.cars?.plate_number} resumed at #${pos} on this phone. Will sync later.`)
      onReload()
      return
    }
    let { error } = await supabase.from('queue_entries').update({ status: 'Waiting', hold_reason: null }).eq('id', entry.id)
    if (error) return alert('Resume failed: ' + error.message)
    alert(`✅ ${entry.cars?.plate_number} is back! Still at #${pos}.`)
    onReload()
  }

  async function moveCar(entry, direction) {
    if (!canAct()) return
    if (direction === 'up' && !isAdmin) return alert('Only Admin can Move Up. Marshal can only Move Down + Hold. Ask Admin.')
    const idx = waitingQueue.findIndex(q => q.id === entry.id)
    if (direction === 'up' && idx === 0) return alert('Already #1')
    if (direction === 'down' && idx === waitingQueue.length - 1) return alert('Already last')
    if (!navigator.onLine) {
      const local = getLocalQueue()
      const li = local.findIndex(q => q.id === entry.id)
      const oi = direction === 'up' ? li - 1 : li + 1
      if (li < 0 || oi < 0 || oi >= local.length) return alert('Cannot move offline')
      const tmp = local[li].arrival_time
      local[li].arrival_time = local[oi].arrival_time
      local[oi].arrival_time = tmp
      local.sort((a, b) => new Date(a.arrival_time) - new Date(b.arrival_time))
      saveLocalQueue(local)
      addPending({ type: 'move', queue_id: entry.id, direction, plate: entry.cars?.plate_number })
      alert(`⚠️ OFFLINE — Moved on this phone. Will sync later.`)
      onReload()
      return
    }
    if (direction === 'up' && isAdmin) {
      const reason = prompt(`Move ${entry.cars?.plate_number} UP from #${idx + 1} to #${idx}? This is logged.\nWhy?`)
      if (!reason) return
      const { error } = await supabase.from('queue_entries').update({ hold_reason: `MOVED UP by ${user?.name}: ${reason}` }).eq('id', entry.id)
      if (error) return alert('Move Up log failed: ' + error.message)
    }
    const other = direction === 'up' ? waitingQueue[idx - 1] : waitingQueue[idx + 1]
    const tempTime = entry.arrival_time
    const { error: e2 } = await supabase.from('queue_entries').update({ arrival_time: other.arrival_time }).eq('id', entry.id)
    const { error: e3 } = await supabase.from('queue_entries').update({ arrival_time: tempTime }).eq('id', other.id)
    if (e2 || e3) return alert('Move failed: ' + (e2?.message || e3?.message))
    onReload()
  }

  const filteredCars = cars.filter(c => c.plate_number.replace(/\s/g, '').toLowerCase().includes(search.replace(/\s/g, '').toLowerCase()))

  // ✅ For the banner: clean name + initials
  const displayName = user?.name || 'Not logged in'
  const initials = displayName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()

  return (
    <div style={{ padding: '10px', width: '100%', boxSizing: 'border-box', maxWidth: 920, margin: '0 auto' }}>
      <style>{`
        * { box-sizing: border-box; }
        .queue-btn { min-width: 0; flex: 1 1 70px; white-space: nowrap; color: #0F172A; -webkit-text-fill-color: #0F172A; }
        .queue-btn-green { color: white !important; -webkit-text-fill-color: white !important; }
        button { -webkit-appearance: none; appearance: none; }
        button:disabled { opacity: 0.6; }
        @media (max-width: 480px) {
          .queue-btn { flex: 1 1 45%; font-size: 12px !important; padding: 10px 6px !important; }
          .queue-status-sub { display: none !important; }
        }
      `}</style>

      {!navigator.onLine && <div style={{ background: '#FEF3C7', border: '1px solid #FDE68A', padding: '7px 10px', borderRadius: 8, marginBottom: 8, fontSize: 12, fontWeight: 700, color: '#92400E', textAlign: 'center', width: '100%', boxSizing: 'border-box' }}>⚠️ OFFLINE — Changes saved on this phone, will sync when internet returns</div>}

      {/* ✅ MUCH BETTER: Premium status pill — avatar + name + stage + Can Edit, 1 row, no repeat */}
      <div style={{ background: '#0F172A', borderRadius: 14, padding: '8px 8px 8px 10px', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8, width: '100%', boxSizing: 'border-box', boxShadow: '0 6px 16px rgba(15,23,42,0.20)' }}>
        {/* Avatar */}
        <div style={{ width: 34, height: 34, borderRadius: '50%', background: isAdmin ? '#FACC15' : '#22C55E', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 13, color: '#0F172A', flexShrink: 0, position: 'relative' }}>
          {initials}
          <span style={{ position: 'absolute', bottom: 0, right: 0, width: 10, height: 10, borderRadius: '50%', background: '#22C55E', border: '2px solid #0F172A' }}></span>
        </div>
        {/* Name + Stage */}
        <div style={{ flex: '1 1 auto', minWidth: 0, lineHeight: 1.25 }}>
          <div style={{ color: 'white', fontWeight: 800, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{displayName}</div>
          <div style={{ color: '#FACC15', fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {isAdmin ? 'ADMIN • ALL STAGES' : `MARSHAL • ${currentStage?.name?.toUpperCase() || ''}`}
            <span className="queue-status-sub" style={{ color: 'rgba(255,255,255,0.55)', fontWeight: 400 }}> • {waitingQueue.length} waiting</span>
          </div>
        </div>
        {/* Status badge */}
        <span style={{ background: isMyStage ? '#22C55E' : '#F59E0B', color: isMyStage ? 'white' : '#0F172A', WebkitTextFillColor: isMyStage ? 'white' : '#0F172A', fontSize: 11, fontWeight: 900, padding: '6px 10px', borderRadius: 999, whiteSpace: 'nowrap', flexShrink: 0 }}>
          {isMyStage ? '✏ CAN EDIT' : '👁 VIEW ONLY'}
        </span>
      </div>

      <div style={{ background: '#FEF3C7', padding: '8px 10px', borderRadius: 8, marginBottom: 8, fontSize: 12, lineHeight: 1.4, width: '100%', boxSizing: 'border-box', color: '#0F172A' }}><b>SMS is AUTOMATIC - Marshal does nothing.</b> System sends SMS at #4, #3, #2, #1 by itself. - Jummotta SACCO</div>

      <div style={{ background: 'white', padding: 12, borderRadius: 12, marginBottom: 10, width: '100%', boxSizing: 'border-box' }}>
        <b style={{ color: '#0F172A', fontSize: 14 }}>Option 1: Scan QR on Car</b>
        <div style={{ display: 'flex', gap: 8, marginTop: 8, width: '100%' }}>
          <button onClick={() => { if (!canAct()) return; setShowScanner(!showScanner) }} disabled={!isMyStage} style={{ flex: 1, minWidth: 0, padding: 13, background: isMyStage ? '#0F172A' : '#CBD5E1', color: 'white', WebkitTextFillColor: 'white', WebkitAppearance: 'none', appearance: 'none', border: 'none', borderRadius: 8, fontWeight: 'bold', fontSize: 15, whiteSpace: 'nowrap' }}>
            {showScanner ? 'Close Camera ✕' : '📷 SCAN QR ON CAR'}
          </button>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 8, width: '100%' }}>
          <input value={qrCode} onChange={e => setQrCode(e.target.value)} placeholder="Or type QR manually" style={{ flex: '1 1 auto', minWidth: 0, padding: 11, borderRadius: 8, border: '1px solid #CBD5E1', fontSize: 14, boxSizing: 'border-box', color: '#0F172A' }} />
          <button onClick={addByQR} disabled={!isMyStage || adding} style={{ flex: '0 0 auto', padding: '11px 14px', background: '#FACC15', color: '#0F172A', WebkitTextFillColor: '#0F172A', WebkitAppearance: 'none', appearance: 'none', border: 'none', borderRadius: 8, fontWeight: 'bold', whiteSpace: 'nowrap' }}>{adding ? 'Adding...' : 'Add'}</button>
        </div>
      </div>

      {showScanner && isMyStage && <QRScanner onScan={(text) => { setQrCode(text); setShowScanner(false); addToQueue(text) }} onClose={() => setShowScanner(false)} />}

      <div style={{ background: 'white', padding: 12, borderRadius: 12, marginBottom: 10, width: '100%', boxSizing: 'border-box' }}>
        <b style={{ color: '#0F172A', fontSize: 14 }}>Option 2: Search Plate</b>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search Plate... e.g. KDJ 123A" style={{ width: '100%', padding: 11, borderRadius: 8, border: '1px solid #CBD5E1', fontSize: 15, marginTop: 8, boxSizing: 'border-box', color: '#0F172A' }} />
        {search && filteredCars.map(car => (
          <div key={car.id} onClick={() => addToQueue(car)} style={{ padding: 11, borderBottom: '1px solid #E2E8F0', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ wordBreak: 'break-word', flex: '1 1 180px', color: '#0F172A' }}><b>{car.plate_number}</b> - {car.vehicle_type} - {car.drivers?.full_name || 'No Driver'}</span><span style={{ color: '#059669', fontWeight: 'bold', whiteSpace: 'nowrap' }}>+ Add → #{waitingQueue.length + 1}</span>
          </div>
        ))}
      </div>

      {nextToLoad && (
        <div style={{ background: '#22C55E', color: 'white', padding: 14, borderRadius: 12, marginBottom: 10, width: '100%', boxSizing: 'border-box' }}>
          <div style={{ fontSize: 12, lineHeight: 1.4, color: 'white' }}>NEXT TO LOAD - {currentStage?.name} {holdCount > 0 ? `• ${holdCount} on Hold (skipped)` : ''}</div>
          <div style={{ fontSize: 'clamp(18px, 5.5vw, 22px)', fontWeight: 'bold', wordBreak: 'break-word', lineHeight: 1.3, marginTop: 4, color: 'white' }}>#{waitingQueue.indexOf(nextToLoad) + 1} {nextToLoad.cars?.plate_number} - {nextToLoad.drivers?.full_name}</div>
          <div style={{ fontSize: 13, marginTop: 2, color: 'white' }}>Waiting {waitingTime(nextToLoad.arrival_time)} | {nextToLoad.cars?.vehicle_type}</div>
          <button onClick={() => loadCar(nextToLoad)} disabled={!isMyStage} style={{ marginTop: 10, padding: '14px 20px', background: '#FFFFFF', color: '#0F172A', WebkitTextFillColor: '#0F172A', WebkitAppearance: 'none', appearance: 'none', border: 'none', borderRadius: 8, fontWeight: 900, fontSize: 16, width: '100%', boxSizing: 'border-box', cursor: 'pointer' }}>LOAD NOW →</button>
        </div>
      )}
      {!nextToLoad && waitingQueue.length > 0 && (
        <div style={{ background: '#FEF3C7', padding: 14, borderRadius: 12, marginBottom: 10, textAlign: 'center', fontWeight: 'bold', width: '100%', boxSizing: 'border-box', color: '#92400E' }}>⏸ All cars On Hold — waiting for drivers to come back. No car to load now.</div>
      )}

      <h3 style={{ fontSize: 'clamp(16px, 4.5vw, 19px)', wordBreak: 'break-word', color: '#0F172A', margin: '10px 0 8px' }}>Waiting Queue - {currentStage?.name} ({waitingQueue.length}) {holdCount > 0 && <span style={{ fontSize: 13, color: '#D97706' }}>• {holdCount} On Hold</span>}</h3>
      {waitingQueue.length === 0 && <div style={{ background: 'white', padding: 18, borderRadius: 12, textAlign: 'center', width: '100%', boxSizing: 'border-box', color: '#0F172A' }}>No cars waiting - Stage is clear ✅</div>}
      {waitingQueue.map((q, i) => {
        const isHeld = q.status === 'On Hold'
        return (
          <div key={q.id} style={{ background: isHeld ? '#FFFBEB' : 'white', padding: 12, borderRadius: 12, marginBottom: 8, border: isHeld ? '2px dashed #F59E0B' : (i < 4 ? '3px solid #FACC15' : '1px solid #E2E8F0'), opacity: isHeld ? 0.85 : 1, width: '100%', boxSizing: 'border-box', overflow: 'hidden' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 'clamp(17px, 5vw, 20px)', fontWeight: 'bold', wordBreak: 'break-word', flex: '1 1 140px', lineHeight: 1.3, color: '#0F172A' }}>#{i + 1} {q.cars?.plate_number} {q._offline ? <span style={{ fontSize: 11, background: '#FEF3C7', padding: '2px 6px', borderRadius: 999, whiteSpace: 'nowrap', color: '#92400E' }}>⚠️ OFFLINE</span> : ''}</span>
              {isHeld
                ? <span style={{ fontSize: 12, background: '#FEF3C7', padding: '4px 8px', borderRadius: 20, fontWeight: 'bold', whiteSpace: 'nowrap', color: '#92400E' }}>⏸ ON HOLD #{i + 1}</span>
                : <span style={{ fontSize: 12, background: '#FEF3C7', padding: '4px 8px', borderRadius: 20, whiteSpace: 'nowrap', color: '#92400E' }}>{i < 4 ? 'SMS Sent ✓' : 'SMS at #4'}</span>}
            </div>
            <div style={{ fontSize: 14, wordBreak: 'break-word', marginTop: 4, color: '#0F172A' }}>{q.drivers?.full_name || 'No Driver'} • {q.drivers?.phone_number || ''} • {q.cars?.vehicle_type}</div>
            <div style={{ fontSize: 13, color: '#64748B', wordBreak: 'break-word' }}>Arrived: {new Date(q.arrival_time).toLocaleTimeString()} • Waiting: {waitingTime(q.arrival_time)}</div>
            {isHeld && <div style={{ fontSize: 13, color: '#92400E', marginTop: 4, fontWeight: 'bold', wordBreak: 'break-word' }}>⏸ Reason: {q.hold_reason || 'Driver not at stage'} — Will be SKIPPED until he comes back, but stays at #{i + 1}</div>}
            {q.hold_reason && q.hold_reason.startsWith('MOVED UP') && !isHeld && <div style={{ fontSize: 12, color: '#DC2626', marginTop: 4, wordBreak: 'break-word' }}>⚠ {q.hold_reason}</div>}
            <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap', width: '100%' }}>
              {isAdmin && <button className="queue-btn" onClick={() => moveCar(q, 'up')} disabled={!isMyStage || i === 0} style={{ padding: '10px 8px', background: '#E0E7FF', color: '#0F172A', WebkitTextFillColor: '#0F172A', WebkitAppearance: 'none', appearance: 'none', border: 'none', borderRadius: 6, fontWeight: 'bold' }}>⬆ Up</button>}
              <button className="queue-btn" onClick={() => moveCar(q, 'down')} disabled={!isMyStage || i === waitingQueue.length - 1} style={{ padding: '10px 8px', background: '#E0E7FF', color: '#0F172A', WebkitTextFillColor: '#0F172A', WebkitAppearance: 'none', appearance: 'none', border: 'none', borderRadius: 6, fontWeight: 'bold' }}>⬇ Down</button>
              {isHeld
                ? <button className="queue-btn queue-btn-green" onClick={() => unholdCar(q)} disabled={!isMyStage} style={{ padding: '10px 8px', background: '#22C55E', color: 'white', WebkitTextFillColor: 'white', WebkitAppearance: 'none', appearance: 'none', border: 'none', borderRadius: 6, fontWeight: 'bold' }}>✅ Resume</button>
                : <button className="queue-btn" onClick={() => holdCar(q)} disabled={!isMyStage} style={{ padding: '10px 8px', background: '#FEF3C7', color: '#0F172A', WebkitTextFillColor: '#0F172A', WebkitAppearance: 'none', appearance: 'none', border: 'none', borderRadius: 6, fontWeight: 'bold' }}>⏸ Hold</button>}
              <button className="queue-btn" onClick={() => loadCar(q)} disabled={!isMyStage || isHeld} style={{ padding: '10px 8px', background: isHeld ? '#E2E8F0' : '#22C55E', color: isHeld ? '#64748B' : 'white', WebkitTextFillColor: isHeld ? '#64748B' : 'white', WebkitAppearance: 'none', appearance: 'none', border: 'none', borderRadius: 6, fontWeight: 'bold' }}>{isHeld ? '⏸ Skipped' : 'Load Now'}</button>
              <button className="queue-btn" onClick={() => removeCar(q)} disabled={!isMyStage} style={{ padding: '10px 8px', background: '#FEE2E2', color: '#991B1B', WebkitTextFillColor: '#991B1B', WebkitAppearance: 'none', appearance: 'none', border: 'none', borderRadius: 6, fontWeight: 'bold' }}>Remove</button>
            </div>
            {!isAdmin && <div style={{ fontSize: 11, color: '#64748B', marginTop: 6 }}>Marshal: Hold + Move Down only. Move Up = Admin only.</div>}
          </div>
        )
      })}

      {loadedToday.length > 0 && <div style={{ marginTop: 16, width: '100%', boxSizing: 'border-box' }}><h3 style={{ color: '#0F172A' }}>Loaded Today - Will Clear</h3>{loadedToday.map(l => (
        <div key={l.id} style={{ background: '#F8FAFC', padding: 10, borderRadius: 8, marginBottom: 6, fontSize: 13, wordBreak: 'break-word', color: '#0F172A' }}>✅ {l.cars?.plate_number} - {l.drivers?.full_name} - Loaded {new Date(l.loaded_at).toLocaleTimeString()}</div>
      ))}</div>}
    </div>
  )
}