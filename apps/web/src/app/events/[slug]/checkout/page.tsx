'use client';

import { useEffect, useMemo, useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { Clock } from 'lucide-react';

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? '');

export default function CheckoutPage() {
  const [clientSecret] = useState('');
  const [expiresAt] = useState(() => new Date(Date.now() + 10 * 60 * 1000).toISOString());
  const [now, setNow] = useState(Date.now());
  const timeLeft = Math.max(0, new Date(expiresAt).getTime() - now);
  const displayTime = useMemo(() => {
    const minutes = Math.floor(timeLeft / 60000);
    const seconds = String(Math.floor((timeLeft % 60000) / 1000)).padStart(2, '0');
    return `${minutes}:${seconds}`;
  }, [timeLeft]);

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <main className="mx-auto max-w-xl px-4 py-8">
      <div className="mb-6 flex items-center justify-center gap-2 rounded-lg border border-marigold/40 bg-white p-3 text-center text-sm text-ink">
        <Clock className="h-5 w-5 text-marigold" />
        Complete your purchase within <span className="font-mono font-bold">{displayTime}</span>
      </div>
      <section className="rounded-lg border border-ink/10 bg-white p-4 shadow-soft">
        <h1 className="text-2xl font-semibold">Checkout</h1>
        <p className="mt-2 text-ink/70">Your reserved tickets are held while this timer is active.</p>
        {clientSecret ? (
          <Elements stripe={stripePromise} options={{ clientSecret }}>
            <PaymentForm />
          </Elements>
        ) : (
          <div className="mt-6 rounded bg-paper p-4 text-sm text-ink/70">
            Create a reservation from an event page to initialize Stripe checkout.
          </div>
        )}
      </section>
    </main>
  );
}

function PaymentForm() {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!stripe || !elements) return;
    setIsProcessing(true);
    setError('');
    const result = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: `${window.location.origin}/my-tickets` },
    });
    if (result.error) {
      setError(result.error.message ?? 'Payment failed');
      setIsProcessing(false);
    }
  }

  return (
    <form className="mt-6" onSubmit={handleSubmit}>
      <PaymentElement />
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
      <button
        className="focus-ring mt-4 w-full rounded bg-moss px-4 py-3 font-semibold text-white disabled:opacity-50"
        disabled={!stripe || isProcessing}
      >
        {isProcessing ? 'Processing...' : 'Complete Purchase'}
      </button>
    </form>
  );
}
