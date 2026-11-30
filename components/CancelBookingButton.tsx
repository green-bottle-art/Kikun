'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { X, XCircle } from 'lucide-react';

export default function CancelBookingButton({ bookingCode }: { bookingCode: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submitCancellation() {
    if (!reason.trim()) {
      setError('Alasan pembatalan wajib diisi.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/bookings/${encodeURIComponent(bookingCode)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'CANCEL', cancelReason: reason.trim() }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Gagal membatalkan pemesanan.');
        return;
      }
      setOpen(false);
      router.refresh();
    } catch {
      setError('Koneksi gagal. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50"
      >
        <XCircle className="h-4 w-4" />
        Batalkan Pesanan
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="presentation">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-booking-title"
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h2 id="cancel-booking-title" className="text-lg font-semibold text-slate-900">Konfirmasi Pembatalan</h2>
                <p className="mt-1 text-sm text-slate-500">Jelaskan alasan pembatalan untuk arsip keputusan.</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Tutup" className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <label htmlFor="cancel-reason" className="mb-1.5 block text-sm font-medium text-slate-700">Alasan Pembatalan</label>
            <textarea
              id="cancel-reason"
              rows={4}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className="w-full resize-none rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-red-400 focus:outline-none focus:ring-2 focus:ring-red-100"
              placeholder="Tuliskan alasan pembatalan..."
              required
            />
            {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
            <div className="mt-5 flex justify-end gap-3">
              <button type="button" onClick={() => setOpen(false)} disabled={loading} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                Kembali
              </button>
              <button type="button" onClick={submitCancellation} disabled={loading} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">
                {loading ? 'Memproses...' : 'Konfirmasi Pembatalan'}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
