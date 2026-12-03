export const formatDate = (iso) => (iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

export const typeLabel = (type) => (type === 'technical' ? 'Technical' : 'HR');

// Maps a 0-100 score to a colour class used across the app.
export const tone = (score) => (score >= 75 ? 'good' : score >= 50 ? 'ok' : 'low');

export const verdict = (score) =>
  score >= 85 ? 'Interview-ready' : score >= 70 ? 'Strong, with a few gaps' : score >= 50 ? 'Getting there' : 'Needs more practice';

// Loads Razorpay's checkout script only when the user is about to pay.
export function loadRazorpay() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => reject(new Error('Could not load the payment window. Check your connection.'));
    document.body.appendChild(script);
  });
}
