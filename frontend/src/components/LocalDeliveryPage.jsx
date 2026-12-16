import React from 'react';
import { Link } from 'react-router-dom';

export default function LocalDeliveryPage() {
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
          Local Delivery Information
        </h1>
        <p style={{ fontSize: '14px', color: '#6B7280', margin: 0 }}>
          Fast, reliable island-wide delivery across Sri Lanka from AURA LUXE.
        </p>
      </div>

      <section style={{ marginBottom: '28px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#111827', marginBottom: '10px' }}>
          1. Order Processing Time
        </h2>
        <p style={{ fontSize: '14.5px', color: '#374151', margin: 0 }}>
          All confirmed orders placed before <strong>2:00 PM (Monday – Saturday)</strong> are processed and dispatched within <strong>1 to 2 business days</strong>. Orders placed on Sundays or Sri Lankan mercantile/public holidays will be processed on the next working day. During peak sale seasons or festive periods, dispatch may take an additional 1–2 business days.
        </p>
      </section>

      <section style={{ marginBottom: '28px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#111827', marginBottom: '10px' }}>
          2. Estimated Delivery Timelines
        </h2>
        <div
          style={{
            border: '1px solid #E5E7EB',
            borderRadius: '8px',
            overflow: 'hidden',
            marginTop: '12px',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px', textAlign: 'left' }}>
            <thead>
              <tr style={{ backgroundColor: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
                <th style={{ padding: '12px 16px', fontWeight: '700', color: '#111827' }}>Delivery Zone</th>
                <th style={{ padding: '12px 16px', fontWeight: '700', color: '#111827' }}>Estimated Time</th>
                <th style={{ padding: '12px 16px', fontWeight: '700', color: '#111827' }}>Service Type</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: '1px solid #E5E7EB' }}>
                <td style={{ padding: '12px 16px' }}>Colombo & Suburbs (Colombo 01 – 15)</td>
                <td style={{ padding: '12px 16px' }}>1 – 2 Working Days</td>
                <td style={{ padding: '12px 16px' }}>Express Courier</td>
              </tr>
              <tr style={{ borderBottom: '1px solid #E5E7EB' }}>
                <td style={{ padding: '12px 16px' }}>Major Cities (Kandy, Galle, Kurunegala, Jaffna, Negombo, etc.)</td>
                <td style={{ padding: '12px 16px' }}>2 – 3 Working Days</td>
                <td style={{ padding: '12px 16px' }}>Standard Island-Wide Courier</td>
              </tr>
              <tr>
                <td style={{ padding: '12px 16px' }}>Outstation & Rural Areas</td>
                <td style={{ padding: '12px 16px' }}>3 – 5 Working Days</td>
                <td style={{ padding: '12px 16px' }}>Standard Island-Wide Courier</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section style={{ marginBottom: '28px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#111827', marginBottom: '10px' }}>
          3. Shipping Charges & Free Delivery
        </h2>
        <ul style={{ paddingLeft: '20px', fontSize: '14.5px', color: '#374151', margin: 0 }}>
          <li style={{ marginBottom: '8px' }}>
            <strong>Free Island-Wide Shipping:</strong> Automatically unlocked when your order subtotal meets or exceeds our free shipping threshold (displayed live in your Shopping Cart).
          </li>
          <li style={{ marginBottom: '8px' }}>
            <strong>Standard Delivery Fee:</strong> Orders below the free shipping threshold carry a flat standard courier fee calculated automatically at checkout.
          </li>
          <li>
            <strong>Payment Methods:</strong> Both <strong>Cash on Delivery (COD)</strong> and <strong>Online Card Payments</strong> are supported across all serviceable locations in Sri Lanka.
          </li>
        </ul>
      </section>

      <section style={{ marginBottom: '28px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#111827', marginBottom: '10px' }}>
          4. Order Tracking & Failed Delivery Attempts
        </h2>
        <p style={{ fontSize: '14.5px', color: '#374151', marginBottom: '10px' }}>
          You can view your live order status anytime under{' '}
          <Link to="/account" style={{ color: '#111827', fontWeight: '600', textDecoration: 'underline' }}>
            My Account
          </Link>
          . Once dispatched, our courier partner will contact you via phone/SMS prior to delivery.
        </p>
        <p style={{ fontSize: '14.5px', color: '#374151', margin: 0 }}>
          Please ensure your contact number and shipping address are accurate at checkout. If a delivery attempt fails because the recipient is unreachable, the courier will attempt redelivery within 24–48 hours before returning the parcel to our warehouse.
        </p>
      </section>

      <div style={{ backgroundColor: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '8px', padding: '18px 20px' }}>
        <p style={{ margin: 0, fontSize: '14px', color: '#374151' }}>
          <strong>Need Delivery Assistance?</strong> Call or WhatsApp our Customer Support team at{' '}
          <strong>+94 (77) 321 1111</strong> (Monday – Saturday, 9:00 AM – 6:00 PM) with your Order ID.
        </p>
      </div>
    </div>
  );
}