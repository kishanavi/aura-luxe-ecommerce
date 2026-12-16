import React from 'react';

export default function ReturnsExchangesPage() {
  return (
    <div
      style={{
        maxWidth: '920px',
        margin: '0 auto',
        padding: '44px 20px 64px',
        fontFamily: 'sans-serif',
        color: '#1F2937',
        lineHeight: 1.75,
      }}
    >
      <div style={{ borderBottom: '1px solid #E5E7EB', paddingBottom: '18px', marginBottom: '28px' }}>
        <p style={{ fontSize: '12px', fontWeight: '700', letterSpacing: '1.2px', color: '#6B7280', textTransform: 'uppercase', margin: '0 0 6px' }}>
          Customer Care
        </p>
        <h1 style={{ fontSize: '30px', fontWeight: '800', color: '#111827', margin: '0 0 8px' }}>
          Returns & Exchanges Policy
        </h1>
        <p style={{ fontSize: '14px', color: '#6B7280', margin: 0 }}>
          Shop with confidence at AURA LUXE — hassle-free size and item exchanges within 7 days.
        </p>
      </div>

      <section style={{ marginBottom: '28px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#111827', marginBottom: '10px' }}>
          1. 7-Day Exchange & Return Window
        </h2>
        <p style={{ fontSize: '14.5px', color: '#374151', margin: 0 }}>
          If you are not completely satisfied with the size, fit, or style of your purchase, you may request an exchange or store-credit return within <strong>7 calendar days</strong> from the date your parcel was delivered. Requests made after 7 days will unfortunately not be eligible.
        </p>
      </section>

      <section style={{ marginBottom: '28px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#111827', marginBottom: '10px' }}>
          2. Eligibility Conditions
        </h2>
        <p style={{ fontSize: '14.5px', color: '#374151', marginBottom: '10px' }}>
          To qualify for a return or exchange, all items must pass our quality inspection upon arrival at our warehouse:
        </p>
        <ul style={{ paddingLeft: '20px', fontSize: '14.5px', color: '#374151', margin: 0 }}>
          <li style={{ marginBottom: '8px' }}>Items must be <strong>unworn, unwashed, unaltered, and free of stains, perfume, or deodorant marks</strong>.</li>
          <li style={{ marginBottom: '8px' }}>All original brand hangtags, barcodes, and inner labels must remain intact and attached.</li>
          <li style={{ marginBottom: '8px' }}>Items must be returned in their original packaging along with the order invoice or Order ID reference.</li>
          <li>Size exchanges are subject to stock availability of the requested size or color.</li>
        </ul>
      </section>

      <section style={{ marginBottom: '28px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#111827', marginBottom: '10px' }}>
          3. Non-Returnable & Non-Exchangeable Items
        </h2>
        <ul style={{ paddingLeft: '20px', fontSize: '14.5px', color: '#374151', margin: 0 }}>
          <li style={{ marginBottom: '8px' }}>Clearance, flash-sale, or promotional items marked as <strong>Final Sale</strong> (unless received damaged or defective).</li>
          <li style={{ marginBottom: '8px' }}>Innerwear, bodysuits, accessories, and gift cards due to hygiene and safety standards.</li>
          <li>Items damaged due to improper washing or customer mishandling.</li>
        </ul>
      </section>

      <section style={{ marginBottom: '28px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#111827', marginBottom: '10px' }}>
          4. Damaged, Defective, or Incorrect Items
        </h2>
        <p style={{ fontSize: '14.5px', color: '#374151', margin: 0 }}>
          In the rare event that you receive a damaged, defective, or wrong item, please notify us within <strong>48 hours of delivery</strong> with clear photos of the product and packaging. AURA LUXE will arrange a free replacement or full refund at zero extra courier cost to you.
        </p>
      </section>

      <section style={{ marginBottom: '28px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#111827', marginBottom: '10px' }}>
          5. How to Request an Exchange or Return
        </h2>
        <ol style={{ paddingLeft: '20px', fontSize: '14.5px', color: '#374151', margin: 0 }}>
          <li style={{ marginBottom: '8px' }}>
            <strong>Contact Support:</strong> Reach out to our team at <strong>+94 (77) 321 1111</strong> with your <strong>Order ID</strong>, item name, and the new size/color you need.
          </li>
          <li style={{ marginBottom: '8px' }}>
            <strong>Pack the Item:</strong> Securely pack the garment in its original packaging with tags attached.
          </li>
          <li style={{ marginBottom: '8px' }}>
            <strong>Courier Dispatch / Pickup:</strong> Send the parcel via your preferred courier or request our arranged pickup service (standard return courier charges apply for size/style preference exchanges).
          </li>
          <li>
            <strong>Inspection & Dispatch:</strong> Once received and verified (within 1–2 working days), your replacement item or store credit/refund will be processed immediately.
          </li>
        </ol>
      </section>
    </div>
  );
}