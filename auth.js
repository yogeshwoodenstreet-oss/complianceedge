// ============================================================
// ComplianceEdge Pro — Auth & Payment Controller
// ============================================================

const AUTH = {
  TOKEN_KEY: 'ce_access_token',
  PLAN_KEY: 'ce_plan_data',

  // ---------- Token Management ----------
  generateToken(planId, durationDays) {
    const expiry = Date.now() + durationDays * 24 * 60 * 60 * 1000;
    const token = btoa(`${planId}:${expiry}:${Math.random().toString(36).slice(2)}`);
    const planData = {
      token,
      planId,
      expiry,
      activatedAt: Date.now(),
      durationDays,
    };
    localStorage.setItem(AUTH.TOKEN_KEY, token);
    localStorage.setItem(AUTH.PLAN_KEY, JSON.stringify(planData));
    return token;
  },

  isValid() {
    const token = localStorage.getItem(AUTH.TOKEN_KEY);
    const raw = localStorage.getItem(AUTH.PLAN_KEY);
    if (!token || !raw) return false;
    try {
      const data = JSON.parse(raw);
      return data.expiry > Date.now();
    } catch {
      return false;
    }
  },

  getPlanData() {
    const raw = localStorage.getItem(AUTH.PLAN_KEY);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch { return null; }
  },

  logout() {
    localStorage.removeItem(AUTH.TOKEN_KEY);
    localStorage.removeItem(AUTH.PLAN_KEY);
    window.location.href = 'index.html';
  },

  requireAuth() {
    if (!AUTH.isValid()) {
      window.location.href = 'pricing.html?reason=login';
    }
  },

  // ---------- Razorpay Payment ----------
  PLANS: {
    starter: {
      id: 'starter',
      name: 'Starter',
      monthly: { amount: 99900, label: '₹999/mo', days: 30, desc: '1 Company · All Modules' },
      yearly:  { amount: 899900, label: '₹8,999/yr', days: 365, desc: '1 Company · All Modules · 2 months FREE' },
    },
    professional: {
      id: 'professional',
      name: 'Professional',
      monthly: { amount: 249900, label: '₹2,499/mo', days: 30, desc: '5 Companies · AI Insights · Export' },
      yearly:  { amount: 2199900, label: '₹21,999/yr', days: 365, desc: '5 Companies · AI Insights · Export · 2 months FREE' },
    },
    enterprise: {
      id: 'enterprise',
      name: 'Enterprise',
      monthly: { amount: 999900, label: '₹9,999/mo', days: 30, desc: 'Unlimited · Team Access · Custom Reports' },
      yearly:  { amount: 8999900, label: '₹89,999/yr', days: 365, desc: 'Unlimited · Team Access · Custom Reports · 2 months FREE' },
    },
  },

  initiatePayment(planId, cycle = 'monthly') {
    const plan = AUTH.PLANS[planId];
    const billing = plan[cycle];

    // ---- Replace with your live Razorpay Key ID ----
    const RAZORPAY_KEY = 'rzp_test_YourKeyHere';

    const options = {
      key: RAZORPAY_KEY,
      amount: billing.amount,          // paise
      currency: 'INR',
      name: 'ComplianceEdge Pro',
      description: `${plan.name} Plan — ${billing.desc}`,
      image: 'https://i.imgur.com/n5tjHFD.png', // replace with your logo
      prefill: { name: '', email: '', contact: '' },
      theme: { color: '#1B3A6B' },
      modal: { backdropclose: false },
      handler: function (response) {
        // In production: verify payment on server.
        // For MVP: generate token on success callback.
        console.log('Payment Success:', response);
        AUTH.generateToken(planId, billing.days);
        AUTH.showSuccessOverlay(plan.name, billing.label);
      },
    };

    const rzp = new Razorpay(options);
    rzp.on('payment.failed', function (response) {
      alert('Payment failed: ' + response.error.description);
    });
    rzp.open();
  },

  // ---------- Demo / Trial Access (No real payment) ----------
  activateDemoAccess(planId = 'professional') {
    AUTH.generateToken(planId, 1); // 1-day demo
    window.location.href = 'dashboard.html';
  },

  showSuccessOverlay(planName, price) {
    const overlay = document.createElement('div');
    overlay.innerHTML = `
      <div style="position:fixed;inset:0;background:rgba(0,0,0,.7);z-index:9999;display:flex;align-items:center;justify-content:center;">
        <div style="background:#fff;border-radius:16px;padding:48px;text-align:center;max-width:420px;box-shadow:0 32px 80px rgba(0,0,0,.3);">
          <div style="font-size:56px;margin-bottom:16px;">🎉</div>
          <h2 style="font-family:Georgia,serif;color:#1B3A6B;margin:0 0 8px;">Payment Successful!</h2>
          <p style="color:#64748b;margin:0 0 24px;">${planName} Plan activated — ${price}</p>
          <a href="dashboard.html" style="display:inline-block;background:#1B3A6B;color:#fff;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px;">Open Dashboard →</a>
        </div>
      </div>`;
    document.body.appendChild(overlay);
  },
};

// Auto-guard dashboard pages
if (document.body && document.body.dataset.protected === 'true') {
  AUTH.requireAuth();
}
