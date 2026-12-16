const nodemailer = require('nodemailer');

const createTransporter = () => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: Number(process.env.EMAIL_PORT) || 587,
    secure: Number(process.env.EMAIL_PORT) === 465,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

const formatCurrency = (amount) =>
  `LKR ${Number(amount || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatOrderDate = (dateValue) => {
  const dateObj = dateValue ? new Date(dateValue) : new Date();
  if (Number.isNaN(dateObj.getTime())) return '';
  return dateObj.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
};

const resolveImageUrl = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  if (trimmed.startsWith('/')) {
    const baseUrl = process.env.BACKEND_URL || process.env.FRONTEND_URL || '';
    return baseUrl ? `${baseUrl.replace(/\/$/, '')}${trimmed}` : '';
  }
  return '';
};

const buildStoreHeader = () => {
  const storeName = process.env.FROM_NAME || 'Aura Luxe';
  const logoUrl = resolveImageUrl(process.env.STORE_LOGO_URL || '');

  if (logoUrl) {
    return `
      <div style="text-align: center; padding: 20px 0 12px;">
        <img
          src="${logoUrl}"
          alt="${storeName}"
          style="max-height: 76px; max-width: 180px; width: auto; height: auto; object-fit: contain; border: 1px solid #111827; padding: 6px 12px; background: #ffffff;"
        />
      </div>
    `;
  }

  return `
    <div style="text-align: center; padding: 20px 0 12px;">
      <span style="display: inline-block; border: 1.5px solid #111827; padding: 8px 18px; font-family: Georgia, 'Times New Roman', serif; font-size: 20px; letter-spacing: 2px; font-weight: 700; color: #111827; text-transform: uppercase;">
        ${storeName}
      </span>
    </div>
  `;
};

const buildItemsRows = (items = []) =>
  items
    .map((item) => {
      const qty = Number(item.quantity) || 1;
      const price = Number(item.price) || 0;
      const variantText = [item.size, item.color].filter(Boolean).join(', ');

      return `
        <tr>
          <td style="padding: 12px 8px; border-bottom: 1px solid #e5e7eb; vertical-align: top;">
            <div style="font-size: 14px; font-weight: 600; color: #111827;">
              ${item.name}${variantText ? ` — ${variantText}` : ''}
            </div>
          </td>
          <td style="padding: 12px 8px; border-bottom: 1px solid #e5e7eb; text-align: center; font-size: 13px; color: #4b5563; vertical-align: top; white-space: nowrap;">
            ×${qty}
          </td>
          <td style="padding: 12px 8px; border-bottom: 1px solid #e5e7eb; text-align: right; font-size: 14px; font-weight: 500; color: #111827; vertical-align: top; white-space: nowrap;">
            ${formatCurrency(price * qty)}
          </td>
        </tr>
      `;
    })
    .join('');

const buildEmailFooter = () => {
  const storeName = process.env.FROM_NAME || 'Aura Luxe';
  const supportEmail = process.env.EMAIL_USER || '';

  return `
    <div style="margin-top: 32px; padding-top: 18px; border-top: 1px solid #e5e7eb; text-align: center; font-size: 12px; color: #6b7280; line-height: 1.65;">
      <p style="margin: 0;">Thank you for shopping with <strong>${storeName}</strong>.</p>
      ${
        supportEmail
          ? `<p style="margin: 4px 0 0;">Questions about your order? Reach us at <a href="mailto:${supportEmail}" style="color: #111827; text-decoration: underline;">${supportEmail}</a>.</p>`
          : ''
      }
      <p style="margin: 8px 0 0; font-size: 11px; color: #9ca3af;">© ${new Date().getFullYear()} ${storeName}. All rights reserved.</p>
    </div>
  `;
};

const sendOrderConfirmationEmail = async (order) => {
  const transporter = createTransporter();
  if (!transporter) {
    console.warn('Email credentials missing in .env; skipping order email.');
    return false;
  }

  const recipientEmail = order.customerEmail || order.shippingAddress?.email;
  if (!recipientEmail) {
    console.warn('Recipient email missing; skipping order confirmation email.');
    return false;
  }

  const customerName = order.shippingAddress?.firstName || 'Customer';
  const orderDateText = formatOrderDate(order.createdAt);
  const paymentMethodText =
    order.paymentMethod === 'COD'
      ? 'Cash on delivery'
      : `Card payment${order.cardLast4 ? ` (•••• ${order.cardLast4})` : ''}`;

  const shippingFeeNumber = Number(order.shippingFee) || 0;
  const shippingDisplay =
    shippingFeeNumber === 0 ? 'Free' : formatCurrency(shippingFeeNumber);

  const htmlContent = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 16px; background: #ffffff; color: #1f2937;">
      ${buildStoreHeader()}

      <h1 style="font-size: 24px; font-weight: 700; color: #111827; margin: 18px 0 12px; line-height: 1.25;">
        Thank you for your order
      </h1>

      <p style="font-size: 14px; margin: 0 0 14px; color: #374151;">
        Hi ${customerName},
      </p>

      <p style="font-size: 14px; margin: 0 0 14px; color: #374151; line-height: 1.6;">
        Just to let you know — we've received your order, and it is now being processed.
      </p>

      <p style="font-size: 14px; margin: 0 0 22px; color: #374151;">
        Here's a reminder of what you've ordered:
      </p>

      <div style="margin-bottom: 14px;">
        <div style="font-size: 17px; font-weight: 700; color: #111827; margin-bottom: 4px;">
          Order summary
        </div>
        <div style="font-size: 13px; color: #6b7280;">
          Order #${order.orderNumber}${orderDateText ? ` (${orderDateText})` : ''}
        </div>
      </div>

      <table style="width: 100%; border-collapse: collapse; margin-top: 8px;">
        <thead>
          <tr style="border-bottom: 1.5px solid #e5e7eb;">
            <th style="padding: 8px; text-align: left; font-size: 12px; font-weight: 600; color: #374151;">Product</th>
            <th style="padding: 8px; text-align: center; font-size: 12px; font-weight: 600; color: #374151;">Quantity</th>
            <th style="padding: 8px; text-align: right; font-size: 12px; font-weight: 600; color: #374151;">Price</th>
          </tr>
        </thead>
        <tbody>
          ${buildItemsRows(order.items || [])}
        </tbody>
      </table>

      <table style="width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 14px;">
        <tr>
          <td style="padding: 6px 8px; color: #4b5563;">Subtotal:</td>
          <td style="padding: 6px 8px; text-align: right; color: #111827;">${formatCurrency(order.subtotal)}</td>
        </tr>
        ${
          Number(order.discount) > 0
            ? `<tr>
                <td style="padding: 6px 8px; color: #4b5563;">Discount:</td>
                <td style="padding: 6px 8px; text-align: right; color: #111827;">-${formatCurrency(order.discount)}</td>
              </tr>`
            : ''
        }
        <tr>
          <td style="padding: 6px 8px; color: #4b5563;">Shipping:</td>
          <td style="padding: 6px 8px; text-align: right; color: #111827;">${shippingDisplay}</td>
        </tr>
        <tr>
          <td style="padding: 8px 8px; font-weight: 700; color: #111827; border-top: 1px solid #e5e7eb;">Total:</td>
          <td style="padding: 8px 8px; text-align: right; font-weight: 700; color: #111827; border-top: 1px solid #e5e7eb;">${formatCurrency(order.total)}</td>
        </tr>
        <tr>
          <td style="padding: 6px 8px; color: #4b5563;">Payment method:</td>
          <td style="padding: 6px 8px; text-align: right; color: #111827;">${paymentMethodText}</td>
        </tr>
      </table>

      <div style="margin-top: 20px; padding: 12px 14px; background: #f9fafb; border-radius: 6px; font-size: 13px; color: #374151; line-height: 1.55;">
        <strong style="color: #111827;">Shipping to:</strong><br/>
        ${order.shippingAddress?.firstName || ''} ${order.shippingAddress?.lastName || ''}<br/>
        ${order.shippingAddress?.street || order.shippingAddress?.address || ''}, ${
          order.shippingAddress?.city || ''
        } ${order.shippingAddress?.postalCode || ''}<br/>
        ${order.shippingAddress?.country || 'Sri Lanka'} • ${order.shippingAddress?.phone || ''}
      </div>

      ${buildEmailFooter()}
    </div>
  `;

  await transporter.sendMail({
    from: `"${process.env.FROM_NAME || 'Aura Luxe'}" <${process.env.EMAIL_USER}>`,
    to: recipientEmail,
    subject: `Your ${process.env.FROM_NAME || 'Aura Luxe'} order has been received! (${order.orderNumber})`,
    html: htmlContent,
  });

  return true;
};

const getStatusMessaging = (status, storeName) => {
  switch (status) {
    case 'Shipped':
      return {
        subjectPrefix: `Your order from ${storeName} is on its way!`,
        heading: 'Good things are heading your way!',
        body: 'Your order has been packed and handed over to our delivery partner.',
        stageLabel: 'SHIPPED',
        accentColor: '#1D4ED8',
        bgTint: '#EFF6FF',
        borderColor: '#60A5FA',
      };
    case 'Out for Delivery':
      return {
        subjectPrefix: `Your ${storeName} order is out for delivery today`,
        heading: 'Almost in your hands!',
        body: 'Your package is out for delivery today. Please keep your phone reachable.',
        stageLabel: 'OUT FOR DELIVERY',
        accentColor: '#6D28D9',
        bgTint: '#F5F3FF',
        borderColor: '#A78BFA',
      };
    case 'Delivered':
      return {
        subjectPrefix: `Your ${storeName} order has been delivered`,
        heading: 'Your order has arrived!',
        body: 'Your order has been delivered. We hope you love what you ordered!',
        stageLabel: 'DELIVERED',
        accentColor: '#15803D',
        bgTint: '#F0FDF4',
        borderColor: '#4ADE80',
      };
    case 'Cancelled':
      return {
        subjectPrefix: `Update on your ${storeName} order`,
        heading: 'Your order has been cancelled',
        body: 'This order has been cancelled as requested. Contact us if you have any questions.',
        stageLabel: 'CANCELLED',
        accentColor: '#B91C1C',
        bgTint: '#FEF2F2',
        borderColor: '#F87171',
      };
    default:
      return {
        subjectPrefix: `Order update from ${storeName}`,
        heading: `Order update: ${status}`,
        body: `Your order status has been updated to ${status}.`,
        stageLabel: String(status || 'UPDATED').toUpperCase(),
        accentColor: '#B45309',
        bgTint: '#FFFBEB',
        borderColor: '#FBBF24',
      };
  }
};

const sendOrderStatusUpdateEmail = async (order) => {
  const transporter = createTransporter();
  if (!transporter) {
    console.warn('Email credentials missing in .env; skipping status update email.');
    return false;
  }

  const recipientEmail = order.customerEmail || order.shippingAddress?.email;
  if (!recipientEmail) {
    console.warn('Recipient email missing; skipping status update email.');
    return false;
  }

  const storeName = process.env.FROM_NAME || 'Aura Luxe';
  const customerName = order.shippingAddress?.firstName || 'Customer';
  const orderDateText = formatOrderDate(order.createdAt);
  const msg = getStatusMessaging(order.orderStatus, storeName);

  const htmlContent = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 16px; background: #ffffff; color: #1f2937;">
      ${buildStoreHeader()}

      <h1 style="font-size: 24px; font-weight: 700; color: #111827; margin: 18px 0 12px; line-height: 1.25;">
        ${msg.heading}
      </h1>

      <p style="font-size: 14px; margin: 0 0 14px; color: #374151;">
        Hi ${customerName},
      </p>

      <div style="margin: 16px 0 24px; padding: 16px 18px; background-color: ${msg.bgTint}; border-left: 5px solid ${msg.accentColor}; border-top: 1px solid ${msg.borderColor}; border-right: 1px solid ${msg.borderColor}; border-bottom: 1px solid ${msg.borderColor}; border-radius: 6px;">
        <div style="font-size: 11px; font-weight: 800; letter-spacing: 0.08em; color: ${msg.accentColor}; text-transform: uppercase; margin-bottom: 6px;">
          ${msg.stageLabel}
        </div>
        <p style="font-size: 16px; font-weight: 700; color: ${msg.accentColor}; margin: 0; line-height: 1.5;">
          ${msg.body}
        </p>
      </div>

      <div style="margin-bottom: 12px;">
        <div style="font-size: 17px; font-weight: 700; color: #111827; margin-bottom: 4px;">
          Order summary
        </div>
        <div style="font-size: 13px; color: #6b7280;">
          Order #${order.orderNumber}${orderDateText ? ` (${orderDateText})` : ''}
        </div>
      </div>

      <table style="width: 100%; border-collapse: collapse; margin-top: 8px;">
        <thead>
          <tr style="border-bottom: 1.5px solid #e5e7eb;">
            <th style="padding: 8px; text-align: left; font-size: 12px; font-weight: 600; color: #374151;">Product</th>
            <th style="padding: 8px; text-align: center; font-size: 12px; font-weight: 600; color: #374151;">Quantity</th>
            <th style="padding: 8px; text-align: right; font-size: 12px; font-weight: 600; color: #374151;">Price</th>
          </tr>
        </thead>
        <tbody>
          ${buildItemsRows(order.items || [])}
        </tbody>
      </table>

      <div style="margin-top: 16px; text-align: right; font-size: 14px; font-weight: 700; color: #111827;">
        Total: ${formatCurrency(order.total)}
      </div>

      ${buildEmailFooter()}
    </div>
  `;

  await transporter.sendMail({
    from: `"${storeName}" <${process.env.EMAIL_USER}>`,
    to: recipientEmail,
    subject: `${msg.subjectPrefix} (${order.orderNumber})`,
    html: htmlContent,
  });

  return true;
};

module.exports = {
  sendOrderConfirmationEmail,
  sendOrderStatusUpdateEmail,
};