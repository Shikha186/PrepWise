import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { errorMessage } from '../api/client';
import Spinner from '../components/Spinner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDate, loadRazorpay } from '../utils/helpers';

export default function Pricing() {
  const { user, refreshUser } = useAuth();
  const [plans, setPlans] = useState(null);
  const [history, setHistory] = useState([]);
  const [buying, setBuying] = useState(null);

  const loadHistory = () => api.get('/payments/history').then((r) => setHistory(r.data.payments));

  useEffect(() => {
    api.get('/payments/plans').then((r) => setPlans(r.data.plans));
    loadHistory();
  }, []);

  // The 3-step Razorpay flow:
  // 1) server creates an order  2) browser opens Razorpay checkout  3) server verifies the signature and adds credits
  const buy = async (plan) => {
    setBuying(plan.id);
    try {
      await loadRazorpay();
      const { data: order } = await api.post('/payments/order', { planId: plan.id });

      const checkout = new window.Razorpay({
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: 'PrepWise',
        description: `${plan.name}: ${plan.credits} interview credits`,
        prefill: { name: user.name, email: user.email },
        theme: { color: '#0B6B57' },
        handler: async (response) => {
          try {
            const { data } = await api.post('/payments/verify', response);
            await refreshUser();
            await loadHistory();
            toast.success(data.alreadyApplied ? 'Credits were already added.' : `${data.added} credits added.`);
          } catch (err) {
            toast.error(`${errorMessage(err)} If money was deducted, contact support with your payment id.`);
          } finally {
            setBuying(null);
          }
        },
        modal: { ondismiss: () => setBuying(null) },
      });
      checkout.on('payment.failed', () => toast.error('Payment failed. You were not charged.'));
      checkout.open();
    } catch (err) {
      toast.error(errorMessage(err));
      setBuying(null);
    }
  };

  if (!plans) return <Spinner />;

  return (
    <>
      <header className="page-head">
        <h1>Credits</h1>
        <p className="muted">One credit buys one mock interview of any length. You have {user.credits} now. Credits never expire.</p>
      </header>

      <ul className="plans">
        {plans.map((p) => (
          <li key={p.id} className={p.popular ? 'plan plan-popular' : 'plan'}>
            <div>
              <h2>{p.name}</h2>
              <p className="muted">{p.blurb}</p>
            </div>
            <div className="plan-buy">
              <p className="price">₹{p.price}</p>
              <p className="muted">{p.credits} interviews · ₹{(p.price / p.credits).toFixed(0)} each</p>
              <button className="btn btn-primary" onClick={() => buy(p)} disabled={Boolean(buying)}>
                {buying === p.id ? 'Opening payment…' : `Buy ${p.credits} credits`}
              </button>
            </div>
          </li>
        ))}
      </ul>

      {history.length > 0 && (
        <section className="section">
          <h2>Past purchases</h2>
          <ul className="list list-plain">
            {history.map((h) => (
              <li key={h._id}>
                <div className="row between full">
                  <span>{h.credits} credits</span>
                  <span className="muted">₹{h.amount} · {formatDate(h.createdAt)}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
