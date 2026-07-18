'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, XCircle } from 'lucide-react';
import { apiClient } from '@/lib/api-client';

interface CheckInResult {
  success: boolean;
  error?: string;
  ticket?: {
    attendeeName: string;
    tierName: string;
    seatLabel?: string;
  };
  alreadyCheckedIn?: {
    at: string;
    by: string;
  };
}

interface ScannerController {
  clear: () => Promise<void>;
}

export default function ScanPage({ params }: { params: { eventId: string } }) {
  const [lastResult, setLastResult] = useState<CheckInResult | null>(null);
  const [scanCount, setScanCount] = useState(0);
  const scannerRef = useRef<ScannerController | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function startScanner() {
      const { Html5QrcodeScanner } = await import('html5-qrcode');
      if (!isMounted) return;

      const scanner = new Html5QrcodeScanner(
        'scanner',
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1,
          showTorchButtonIfSupported: true,
        },
        false,
      );
      scannerRef.current = scanner;

      scanner.render(
        async (decodedText) => {
          scanner.pause();
          try {
            const result = await apiClient<CheckInResult>(`/events/${params.eventId}/checkin`, {
              method: 'POST',
              body: JSON.stringify({ qrToken: decodedText }),
            });
            setLastResult(result);
            if (result.success) setScanCount((current) => current + 1);
          } catch {
            setLastResult({ success: false, error: 'Network error. Please try again.' });
          }
          setTimeout(() => {
            scanner.resume();
            setLastResult(null);
          }, 2500);
        },
        () => {},
      );
    }

    startScanner();
    return () => {
      isMounted = false;
      scannerRef.current?.clear();
    };
  }, [params.eventId]);

  return (
    <main className="min-h-screen bg-ink text-white">
      <div className="mx-auto max-w-md px-4 py-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold">
            <Camera className="h-5 w-5 text-marigold" />
            Scan Tickets
          </div>
          <p className="text-sm text-white/60">Scanned: {scanCount}</p>
        </div>
        <div id="scanner" className="overflow-hidden rounded-lg bg-white text-ink" />
      </div>
      {lastResult && (
        <div
          className={`fixed inset-x-4 bottom-8 rounded-lg p-6 text-center shadow-soft ${
            lastResult.success ? 'bg-moss' : 'bg-clay'
          }`}
        >
          {lastResult.success ? (
            <>
              <CheckCircle2 className="mx-auto h-12 w-12" />
              <p className="mt-2 text-xl font-semibold">{lastResult.ticket?.attendeeName}</p>
              <p className="text-sm text-white/80">{lastResult.ticket?.tierName}</p>
            </>
          ) : (
            <>
              <XCircle className="mx-auto h-12 w-12" />
              <p className="mt-2 text-lg font-semibold">{lastResult.error}</p>
              {lastResult.alreadyCheckedIn && (
                <p className="mt-1 text-sm text-white/80">By {lastResult.alreadyCheckedIn.by}</p>
              )}
            </>
          )}
        </div>
      )}
    </main>
  );
}
