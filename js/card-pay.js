/* card-pay.js — "Pay by card" through Razorpay Checkout (cards incl. international, UPI, netbanking, wallets).
   VSPay.enabled()  → Promise<boolean>   (true only when the server has the Razorpay secret)
   VSPay.pay({kind:'numerology'|'books'|'bid', ref, amount (bids only), pkg, addons, lines, expect, name, email, phone, description})
     → Promise<{payment_id, order_id, method, amount, international}>  (verified on the server) — rejects with Error(message)
   The amount is always computed on the server (/api/pay); the browser cannot change it. */
(function () {
  let state = null, lib = null;
  const loadLib = () => lib || (lib = new Promise((res, rej) => {
    if (window.Razorpay) return res();
    const s = document.createElement("script"); s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = res; s.onerror = () => { lib = null; rej(new Error("Could not load the card payment window. Check your internet connection and try again.")); };
    document.head.appendChild(s);
  }));
  const post = (body) => fetch("/api/pay", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then(r => r.json().catch(() => ({ ok: false })));

  window.VSPay = {
    enabled() {
      if (state) return state;
      if ((window.SITE_CONFIG || {}).cardPayments === false) return (state = Promise.resolve(false));
      return (state = fetch("/api/pay", { cache: "no-store" }).then(r => r.ok ? r.json() : { enabled: false }).then(j => !!j.enabled).catch(() => false));
    },
    async pay(o) {
      await loadLib();
      const ord = await post({ action: "order", kind: o.kind, ref: o.ref, pkg: o.pkg, addons: o.addons, lines: o.lines, amount: o.amount, expect: o.expect, name: o.name, email: o.email, phone: o.phone });
      if (!ord.ok) {
        if (ord.error === "price-changed") throw new Error("The price has changed. Please reload the page and try again.");
        throw new Error("Card payment is not available right now. Please pay by UPI, or try again in a few minutes.");
      }
      return new Promise((resolve, reject) => {
        const rzp = new window.Razorpay({
          key: ord.key, order_id: ord.order_id, amount: ord.amount * 100, currency: "INR",
          name: "Vishal Singh", description: (o.description || o.ref).slice(0, 250),
          image: new URL("assets/logo-square.png", location.href).href,
          prefill: { name: o.name || "", email: o.email || "", contact: o.phone || "" },
          notes: { ref: o.ref }, theme: { color: "#D4AF6A" },
          handler: async (r) => {
            const v = await post({ action: "verify", order_id: r.razorpay_order_id, payment_id: r.razorpay_payment_id, signature: r.razorpay_signature });
            if (v.ok) resolve({ payment_id: v.payment_id, order_id: v.order_id, method: v.method, amount: v.amount, international: v.international, card_network: v.card_network });
            else reject(new Error("We could not confirm this payment automatically (payment ID " + r.razorpay_payment_id + "). Please send this ID on WhatsApp; do not pay again."));
          },
          modal: { ondismiss: () => reject(new Error("dismissed")) },
        });
        rzp.on("payment.failed", (e) => { /* Razorpay shows its own retry screen; we only log */ console.warn("Payment failed", e && e.error && e.error.description); });
        rzp.open();
      });
    },
  };
})();
