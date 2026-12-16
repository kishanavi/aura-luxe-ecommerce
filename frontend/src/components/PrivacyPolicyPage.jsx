import React from 'react';

export default function PrivacyPolicyPage() {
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
          Privacy Policy
        </h1>
        <p style={{ fontSize: '13.5px', color: '#6B7280', margin: 0 }}>
          Effective Date: January 1, 2026 • Last Updated: December 2026
        </p>
      </div>

      <p style={{ fontSize: '14.5px', color: '#374151', marginBottom: '24px' }}>
        At <strong>AURA LUXE</strong>, we value your trust and are committed to safeguarding your personal information. This Privacy Policy explains how we collect, use, store, and protect your data when you browse our website, create an account, or place an order with us.
      </p>

      <section style={{ marginBottom: '26px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#111827', marginBottom: '10px' }}>
          1. Information We Collect
        </h2>
        <ul style={{ paddingLeft: '20px', fontSize: '14.5px', color: '#374151', margin: 0 }}>
          <li style={{ marginBottom: '8px' }}>
            <strong>Account & Identity Information:</strong> Full name, email address, phone number, and encrypted login credentials when you register an account.
          </li>
          <li style={{ marginBottom: '8px' }}>
            <strong>Order & Delivery Details:</strong> Shipping address, billing details, order history, wishlist items, and delivery instructions.
          </li>
          <li style={{ marginBottom: '8px' }}>
            <strong>Payment Information:</strong> Payment method selected (Cash on Delivery or Card) and transaction reference IDs. We do <strong>not</strong> store raw credit/debit card numbers or CVV codes on our servers.
          </li>
          <li>
            <strong>Technical & Usage Data:</strong> Browser type, device screen resolution, IP address, and session preferences used to optimize site performance and shopping cart functionality.
          </li>
        </ul>
      </section>

      <section style={{ marginBottom: '26px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#111827', marginBottom: '10px' }}>
          2. How We Use Your Information
        </h2>
        <ul style={{ paddingLeft: '20px', fontSize: '14.5px', color: '#374151', margin: 0 }}>
          <li style={{ marginBottom: '8px' }}>To process, pack, ship, and deliver your fashion orders accurately.</li>
          <li style={{ marginBottom: '8px' }}>To provide order confirmations, delivery updates, and responsive customer support.</li>
          <li style={{ marginBottom: '8px' }}>To sync your shopping cart, saved addresses, and wishlist across sessions.</li>
          <li style={{ marginBottom: '8px' }}>To send promotional offers, new arrival alerts, and discount codes — <strong>only if you subscribe</strong> to our newsletter.</li>
          <li>To detect and prevent fraudulent orders or unauthorized account access.</li>
        </ul>
      </section>

      <section style={{ marginBottom: '26px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#111827', marginBottom: '10px' }}>
          3. Sharing of Information with Trusted Partners
        </h2>
        <p style={{ fontSize: '14.5px', color: '#374151', margin: 0 }}>
          We <strong>never sell, rent, or trade</strong> your personal data to third-party marketers. We share only the minimum necessary details with trusted service providers strictly required to fulfill your order — such as local courier partners (name, delivery address, and phone number) and secure payment gateways.
        </p>
      </section>

      <section style={{ marginBottom: '26px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#111827', marginBottom: '10px' }}>
          4. Cookies & Local Storage
        </h2>
        <p style={{ fontSize: '14.5px', color: '#374151', margin: 0 }}>
          Our application uses browser storage and essential cookies to keep you signed in, preserve items in your Shopping Cart and Wishlist, and remember your delivery preferences. You can clear or disable browser storage anytime through your browser settings, though certain site features may require you to sign in again.
        </p>
      </section>

      <section style={{ marginBottom: '26px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#111827', marginBottom: '10px' }}>
          5. Data Security & Your Rights
        </h2>
        <p style={{ fontSize: '14.5px', color: '#374151', marginBottom: '10px' }}>
          We implement industry-standard security controls, encrypted password hashing, and restricted administrative access to protect your personal records.
        </p>
        <p style={{ fontSize: '14.5px', color: '#374151', margin: 0 }}>
          You have the right to review, update, or request deletion of your account information, or opt out of promotional emails at any time by contacting our support team at <strong>+94 (77) 321 1111</strong>.
        </p>
      </section>
    </div>
  );
}