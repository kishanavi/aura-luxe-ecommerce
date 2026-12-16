const nodemailer = require('nodemailer');
const Subscriber = require('../models/Subscriber');

const sendCouponOfferEmail = async (coupon) => {
  try {
    const subscribers = await Subscriber.find({}, 'email');
    if (!subscribers || subscribers.length === 0) return;

    const recipientEmails = subscribers.map((s) => s.email);

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS,
      },
    });

    const discountText =
      coupon.discountType === 'percentage'
        ? `${coupon.discountValue}% OFF`
        : `LKR ${coupon.discountValue} OFF`;

    await transporter.sendMail({
      from: `"AURA LUXE" <${process.env.MAIL_USER}>`,
      bcc: recipientEmails,
      subject: `Exclusive Coupon Offer: Use Code ${coupon.code} for ${discountText}!`,
      html: `
        <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #E5E7EB; border-radius: 8px;">
          <h2 style="color: #111827; margin-top: 0;">Special Coupon Offer from AURA LUXE!</h2>
          <p style="color: #374151; font-size: 14px; line-height: 1.6;">
            Thank you for subscribing to AURA LUXE! Enjoy an exclusive discount on your next fashion order.
          </p>
          <div style="background-color: #F9FAFB; border: 1px dashed #111827; padding: 16px; text-align: center; border-radius: 6px; margin: 20px 0;">
            <p style="margin: 0 0 6px; font-size: 12px; color: #6B7280; text-transform: uppercase;">Use Promo Code</p>
            <h1 style="margin: 0; font-size: 26px; letter-spacing: 2px; color: #111827;">${coupon.code}</h1>
            <p style="margin: 8px 0 0; font-size: 14px; font-weight: 700; color: #E53935;">${discountText}</p>
          </div>
          <p style="color: #6B7280; font-size: 12px; margin-bottom: 0;">
            Apply this code at checkout before it expires. Happy Shopping!
          </p>
        </div>
      `,
    });

    console.log(`Coupon email sent to ${recipientEmails.length} subscribers.`);
  } catch (error) {
    console.error('Error sending coupon email:', error.message);
  }
};

module.exports = sendCouponOfferEmail;