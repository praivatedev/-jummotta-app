import { useEffect, useRef } from 'react'
import { Html5QrcodeScanner } from 'html5-qrcode'

export default function QRScanner({ onScan, onClose }) {
  const scannerRef = useRef(null)

  useEffect(() => {
    const scanner = new Html5QrcodeScanner(
      'qr-reader',
      {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        rememberLastUsedCamera: true,
        showTorchButtonIfSupported: true,
      },
      false
    )

    scanner.render(
      (decodedText) => {
        scanner.clear().then(() => onScan(decodedText))
      },
      () => {}
    )
    scannerRef.current = scanner

    return () => {
      scanner.clear().catch(() => {})
    }
  }, [])

  return (
    <div style={{ background: 'white', padding: 16, borderRadius: 12, marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <b>📷 Scan QR on Windscreen</b>
        <button onClick={onClose} style={{ padding: '6px 12px', background: '#FEE2E2', border: 'none', borderRadius: 6, fontWeight: 'bold' }}>Close Camera ✕</button>
      </div>
      <p style={{ fontSize: 13, color: '#64748B' }}>Point camera at QR sticker on car windscreen. Keep steady, good light.</p>
      <div id="qr-reader" style={{ width: '100%' }}></div>
      <p style={{ fontSize: 12, textAlign: 'center', color: '#94A3B8' }}>If camera doesn't open, allow Camera permission in browser. Use Chrome on phone.</p>
    </div>
  )
}