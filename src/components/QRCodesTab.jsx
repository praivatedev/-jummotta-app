import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'

export default function QRCodesTab({ cars = [] }) {
  const [qrUrls, setQrUrls] = useState({})
  const [selected, setSelected] = useState('all') // all | one plate
  const [search, setSearch] = useState('')

  // ✅ Generate QR for every car — QR content = PLATE ONLY
  // This is what your QueueTab scanner already reads
  useEffect(() => {
    async function gen() {
      const out = {}
      for (const car of cars) {
        if (!car.plate_number) continue
        try {
          // QR contains ONLY plate — e.g. "KDJ 123A"
          out[car.id] = await QRCode.toDataURL(car.plate_number.trim(), {
            width: 300,
            margin: 1,
            color: { dark: '#0F172A', light: '#FFFFFF' },
          })
        } catch (e) { console.log(e) }
      }
      setQrUrls(out)
    }
    gen()
  }, [cars])

  const filtered = cars.filter(c => {
    if (search && !c.plate_number.toLowerCase().includes(search.toLowerCase())) return false
    if (selected !== 'all' && c.id !== selected) return false
    return true
  })

  function handlePrint() {
    window.print()
  }

  async function downloadOne(car) {
    const url = qrUrls[car.id]
    if (!url) return
    const a = document.createElement('a')
    a.href = url
    a.download = `JUMMOTTA-QR-${car.plate_number.replace(/\s/g, '')}.png`
    a.click()
  }

  return (
    <div style={{ padding: '16px 12px', maxWidth: 920, margin: '0 auto', width: '100%', boxSizing: 'border-box' }}>
      <style>{`
        * { box-sizing: border-box; }
        @media print {
          body * { visibility: hidden; }
          .print-area, .print-area * { visibility: visible; }
          .print-area { position: absolute; left: 0; top: 0; width: 100%; padding: 0 !important; margin: 0 !important; }
          .no-print { display: none !important; }
          .sticker { break-inside: avoid; page-break-inside: avoid; border: 1px dashed #94A3B8 !important; }
        }
        @media (max-width: 480px) {
          .qr-grid { grid-template-columns: 1fr 1fr !important; gap: 8px !important; }
          .sticker-qr { width: 90px !important; height: 90px !important; }
          .sticker-plate { font-size: 13px !important; }
        }
      `}</style>

      {/* HEADER — hidden when printing */}
      <div className="no-print" style={{ background: '#0F172A', color: 'white', borderRadius: 18, padding: 16, marginBottom: 12 }}>
        <div style={{ fontSize: 11, letterSpacing: 1, fontWeight: 700, opacity: 0.7 }}>JUMMOTTA SACCO • ADMIN ONLY</div>
        <div style={{ fontSize: 22, fontWeight: 900, marginTop: 4 }}>📷 QR Stickers for Cars</div>
        <div style={{ fontSize: 13, opacity: 0.8, marginTop: 4, lineHeight: 1.5 }}>Print → Cut → Stick on windscreen inside. Marshal scans to add car to queue.</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
          <span style={{ background: 'rgba(255,255,255,0.12)', padding: '6px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700 }}>🚗 {cars.length} Cars</span>
          <span style={{ background: 'rgba(255,255,255,0.12)', padding: '6px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700 }}>QR = Plate Number Only</span>
        </div>
      </div>

      {/* CONTROLS — hidden when printing */}
      <div className="no-print" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Search plate — e.g. KDJ..." style={{ flex: '1 1 200px', padding: 12, borderRadius: 12, border: '1px solid #E2E8F0', background: 'white', fontSize: 15 }} />
        <select value={selected} onChange={e => setSelected(e.target.value)} style={{ flex: '1 1 160px', padding: 12, borderRadius: 12, border: '1px solid #E2E8F0', background: 'white', fontSize: 14 }}>
          <option value="all">All Cars ({cars.length})</option>
          {cars.map(c => <option key={c.id} value={c.id}>{c.plate_number}</option>)}
        </select>
        <button onClick={handlePrint} style={{ flex: '0 0 auto', padding: '12px 20px', background: '#FACC15', border: 'none', borderRadius: 12, fontWeight: 900, fontSize: 15, cursor: 'pointer', whiteSpace: 'nowrap' }}>🖨 Print Stickers</button>
      </div>

      <div className="no-print" style={{ background: '#FEF3C7', border: '1px solid #FDE68A', borderRadius: 12, padding: '10px 12px', fontSize: 12, color: '#92400E', lineHeight: 1.6, marginBottom: 12 }}>
        <b>How to print:</b> 1. Click Print Stickers → 2. In print dialog choose A4 → 3. Turn OFF Headers/Footers → 4. Print on <b>waterproof sticker paper</b> or normal paper + clear tape. Cut on dashed lines.
      </div>

      {/* STICKERS — this is what prints */}
      <div className="print-area qr-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
        {filtered.length === 0 && <div style={{ background: 'white', borderRadius: 16, padding: 32, textAlign: 'center', color: '#64748B', gridColumn: '1 / -1' }}>No cars found. Add cars in Cars tab first.</div>}
        {filtered.map(car => (
          <div key={car.id} className="sticker" style={{ background: 'white', borderRadius: 16, border: '2px dashed #CBD5E1', padding: '14px 10px 12px', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
            {/* Top bar */}
            <div style={{ background: '#0F172A', color: 'white', margin: '-14px -10px 10px', padding: '8px 6px', fontSize: 11, fontWeight: 900, letterSpacing: 2 }}>JUMMOTTA SACCO</div>
            <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: 1, color: '#64748B' }}>★ STAGEMARSHAL ★</div>
            {/* QR */}
            {qrUrls[car.id] ? (
              <img className="sticker-qr" src={qrUrls[car.id]} alt={`QR ${car.plate_number}`} style={{ width: 140, height: 140, margin: '8px auto', display: 'block' }} />
            ) : (
              <div style={{ width: 140, height: 140, margin: '8px auto', background: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: '#94A3B8' }}>Generating...</div>
            )}
            {/* Plate — BIG, readable */}
            <div className="sticker-plate" style={{ fontSize: 20, fontWeight: 900, color: '#0F172A', letterSpacing: 1, wordBreak: 'break-word' }}>{car.plate_number}</div>
            {/* ✅ REMOVED vehicle_type — only driver name now */}
            <div style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>{car.driver_name || car.drivers?.full_name || 'Driver'}</div>
            <div style={{ fontSize: 10, color: '#94A3B8', marginTop: 8, lineHeight: 1.4 }}>Scan to add to queue<br />Stick INSIDE windscreen</div>
            {/* Download — hidden when printing */}
            <button onClick={() => downloadOne(car)} className="no-print" style={{ marginTop: 10, padding: '8px 14px', background: '#F1F5F9', border: '1px solid #E2E8F0', borderRadius: 999, fontSize: 12, fontWeight: 800, cursor: 'pointer' }}>⬇ Download PNG</button>
          </div>
        ))}
      </div>

      <p className="no-print" style={{ textAlign: 'center', fontSize: 12, color: '#94A3B8', marginTop: 16 }}>Showing {filtered.length} of {cars.length} cars • QR contains plate only — works with your existing scanner</p>
    </div>
  )
}