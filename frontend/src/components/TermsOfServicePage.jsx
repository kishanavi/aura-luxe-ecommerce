import React from 'react';

export default function TermsOfServicePage() {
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
          Legal & Compliance
        </p>
        <h1 style={{ fontSize: '30px', fontWeight: '800', color: '#111827', margin: '0 0 8px' }}>
          Terms of Service
        </h1>
        <p style={{ fontSize: '13.5px', color: '#6B7280', margin: 0 }}>
          Effective Date: January 1, 2026 • Applicable to all AURA LUXE Store Users
        </p>
      </div>

      <p style={{ fontSize: '14.5px', color: '#374151', marginBottom: '24px' }}>
        Welcome to <strong>AURA LUXE</strong>. By accessing, browsing, or purchasing products through our web application, you acknowledge that you have read, understood, and agreed to be bound by these Terms of Service.
      </p>

      <section style={{ marginBottom: '26px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#111827', marginBottom: '10px' }}>
          1. General Use & Account Responsibility
        </h2>
        <ul style={{ paddingLeft: '20px', fontSize: '14.5px', color: '#374151', margin: 0 }}>
          <li style={{ marginBottom: '8px' }}>You agree to provide accurate, current, and complete information when creating an account or placing an order.</li>
          <li style={{ marginBottom: '8px' }}>You are responsible for maintaining the confidentiality of your account credentials and for all activities occurring under your account.</li>
          <li>Any misuse of the platform, automated scraping, fraudulent orders, or abuse of promotional codes may result in immediate account suspension.</li>
        </ul>
      </section>

      <section style={{ marginBottom: '26px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#111827', marginBottom: '10px' }}>
          2. Product Descriptions, Colors & Availability
        </h2>
        <p style={{ fontSize: '14.5px', color: '#374151', margin: 0 }}>
          We make every effort to display garment colors, fabric textures, and sizing measurements as accurately as possible. However, slight variations in color may occur due to studio lighting or individual screen/display settings. All products are subject to stock availability, and we reserve the right to limit quantities or discontinue items without prior notice.
        </p>
      </section>

      <section style={{ marginBottom: '26px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#111827', marginBottom: '10px' }}>
          3. Pricing, Coupons & Payments
        </h2>
        <ul style={{ paddingLeft: '20px', fontSize: '14.5px', color: '#374151', margin: 0 }}>
          <li style={{ marginBottom: '8px' }}>All prices are listed in <strong>Sri Lankan Rupees (LKR)</strong> unless stated otherwise, and are subject to change without prior notice.</li>
          <li style={{ marginBottom: '8px' }}>Discount coupons and promotional offers are valid only during their specified period and cannot be combined unless explicitly permitted.</li>
          <li>For <strong>Cash on Delivery (COD)</strong> orders, full payment must be handed over in cash to the courier representative at the time of delivery.</li>
        </ul>
      </section>

      <section style={{ marginBottom: '26px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#111827', marginBottom: '10px' }}>
          4. Order Acceptance & Cancellation
        </h2>
        <p style={{ fontSize: '14.5px', color: '#374151', margin: 0 }}>
          Order confirmation signifies receipt of your order request. AURA LUXE reserves the right to cancel or refuse an order if an item becomes unexpectedly out of stock, if a pricing/system error occurs, or if delivery details cannot be verified. Customers may request an order cancellation only before the parcel has been dispatched from our warehouse.
        </p>
      </section>

      <section style={{ marginBottom: '26px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#111827', marginBottom: '10px' }}>
          5. Intellectual Property
        </h2>
        <p style={{ fontSize: '14.5px', color: '#374151', margin: 0 }}>
          All brand names, logos (<strong>AURA LUXE</strong>), product photography, graphics, layout designs, and written content on this website are the intellectual property of AURA LUXE and may not be copied, reproduced, or used commercially without written permission.
        </p>
      </section>

      <section style={{ marginBottom: '26px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#111827', marginBottom: '10px' }}>
          6. Governing Law & Contact
        </h2>
        <p style={{ fontSize: '14.5px', color: '#374151', margin: 0 }}>
          These Terms of Service are governed by and construed in accordance with the laws of <strong>Sri Lanka</strong>. For any questions regarding these terms, please contact our support desk at <strong>+94 (77) 321 1111</strong>.
        </p>
      </section>
    </div>
  );
}