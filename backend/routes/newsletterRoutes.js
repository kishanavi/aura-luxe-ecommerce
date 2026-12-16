const express = require('express');
const nodemailer = require('nodemailer');
const Subscriber = require('../models/Subscriber');

const router = express.Router();

// 1. Subscribe email
router.post('/subscribe', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || !email.trim()) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await Subscriber.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(200).json({ message: 'You are already subscribed!' });
    }

    await Subscriber.create({ email: normalizedEmail });
    res.status(201).json({ message: 'Subscribed successfully!' });
  } catch (err) {
    res.status(500).json({ message: 'Subscription failed', error: err.message });
  }
});

// 2. Send coupon offer email to all subscribers
router.post('/send-coupon', async (req, res) => {
  console.log('📩 /send-coupon hit with body:', req.body);
  try {
    const { code, discountType, discountValue, minOrderAmount, expiryDate } = req.body;
    const subscribers = await Subscriber.find({}, 'email');
    console.log('👥 Found subscribers:', subscribers.length);

    if (!subscribers || subscribers.length === 0) {
      return res.status(200).json({ message: 'No subscribers yet', sentCount: 0 });
    }

    const recipientEmails = subscribers.map((s) => s.email);
    const discountText =
      discountType === 'percentage'
        ? `${discountValue}% OFF`
        : `LKR ${discountValue} OFF`;

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    await transporter.sendMail({
      from: `"AURA LUXE" <${process.env.EMAIL_USER}>`,
      bcc: recipientEmails,
      subject: `Special Offer: Use Coupon ${code} for ${discountText}!`,
      html: `
        <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #E5E7EB; border-radius: 8px;">
          <h2 style="color: #111827; margin-top: 0;">Exclusive Coupon from AURA LUXE!</h2>
          <div style="background-color: #F9FAFB; border: 1px dashed #111827; padding: 16px; text-align: center; border-radius: 6px; margin: 18px 0;">
            <p style="margin: 0 0 6px; font-size: 12px; color: #6B7280;">COUPON CODE</p>
            <h1 style="margin: 0; font-size: 26px; letter-spacing: 2px; color: #111827;">${code}</h1>
            <p style="margin: 8px 0 0; font-size: 15px; font-weight: 700; color: #E53935;">${discountText}</p>
            ${minOrderAmount > 0 ? `<p style="margin: 6px 0 0; font-size: 12px; color: #4B5563;">Min Order: LKR ${minOrderAmount}</p>` : ''}
            ${expiryDate ? `<p style="margin: 4px 0 0; font-size: 12px; color: #4B5563;">Valid Until: ${expiryDate}</p>` : ''}
          </div>
          <p style="color: #6B7280; font-size: 12px; margin-bottom: 0;">Apply this code at checkout on AURA LUXE.</p>
        </div>
      `,
    });

    console.log(`✅ Coupon email sent to ${recipientEmails.length} subscriber(s).`);
    res.status(200).json({
      message: 'Coupon email sent successfully',
      sentCount: recipientEmails.length,
    });
  } catch (err) {
    console.error('❌ Error sending coupon email:', err.message);
    res.status(500).json({ message: 'Failed to send coupon email', error: err.message });
  }
});

// 3. Get all subscribers (for Admin panel)
router.get('/subscribers', async (req, res) => {
  try {
    const subscribers = await Subscriber.find().sort({ createdAt: -1 });
    res.status(200).json({ subscribers });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load subscribers', error: err.message });
  }
});

// 4. Delete a subscriber by ID (optional)
router.delete('/subscribers/:id', async (req, res) => {
  try {
    await Subscriber.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'Subscriber removed' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to remove subscriber', error: err.message });
  }
});

module.exports = router;