import { PageShell, PageHeader } from "@/components/landing/PageShell";

export function ShippingPolicyPage() {
  return (
    <PageShell>
      <PageHeader title="Shipping policy" breadcrumbs={[{ label: "Home", to: "/" }, { label: "Shipping policy" }]} />
      <section className="max-w-3xl mx-auto px-5 py-16 prose prose-coal">
        <h2>Delivery times</h2>
        <p>Karachi metro: same-day or next-day dispatch. All other cities in Pakistan: 2–5 business days.</p>
        <h2>Free shipping</h2>
        <p>Orders over Rs 2,500 qualify for free delivery. Orders under Rs 2,500 carry a flat Rs 200 shipping fee.</p>
        <h2>Order tracking</h2>
        <p>Once shipped, you'll receive a tracking number via email. You can also track your orders from the <a href="/account/orders">My Orders</a> page.</p>
        <h2>Cash on Delivery</h2>
        <p>We accept Cash on Delivery (COD) across all major cities in Pakistan.</p>
      </section>
    </PageShell>
  );
}

export function ReturnPolicyPage() {
  return (
    <PageShell>
      <PageHeader title="Return policy" breadcrumbs={[{ label: "Home", to: "/" }, { label: "Return policy" }]} />
      <section className="max-w-3xl mx-auto px-5 py-16 prose prose-coal">
        <h2>7-day returns</h2>
        <p>If you're not satisfied with your purchase, you can return it within 7 days of delivery — no questions asked.</p>
        <h2>How to return</h2>
        <p>Contact us via the <a href="/contact">Contact page</a> with your order number. We'll arrange a free pickup from your address.</p>
        <h2>Refund timeline</h2>
        <p>Refunds are processed within 48 hours of receiving the returned item.</p>
      </section>
    </PageShell>
  );
}

export function PrivacyPage() {
  return (
    <PageShell>
      <PageHeader title="Privacy policy" breadcrumbs={[{ label: "Home", to: "/" }, { label: "Privacy" }]} />
      <section className="max-w-3xl mx-auto px-5 py-16 prose prose-coal">
        <p>We collect only the information necessary to process your orders and improve your shopping experience. We do not sell your data to third parties.</p>
        <p>Your email is used for order confirmations and, if you subscribe, our newsletter. You can unsubscribe at any time.</p>
        <p>Payment information is never stored on our servers.</p>
      </section>
    </PageShell>
  );
}

export function TermsPage() {
  return (
    <PageShell>
      <PageHeader title="Terms & conditions" breadcrumbs={[{ label: "Home", to: "/" }, { label: "Terms" }]} />
      <section className="max-w-3xl mx-auto px-5 py-16 prose prose-coal">
        <p>By using Kifayat.co, you agree to our terms of service. All products are genuine and sourced from verified suppliers. Prices are listed in Pakistani Rupees (PKR).</p>
        <p>Kifayat reserves the right to cancel orders in case of pricing errors or stock unavailability.</p>
      </section>
    </PageShell>
  );
}
