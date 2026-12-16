const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const Order = require('../models/Order');

const md5Upper = (str) =>
  crypto.createHash('md5').update(String(str)).digest('hex').toUpperCase();

// 1. PayHere Checkout Hash & Payload உருவாக்கும் endpoint
router.post('/init', (req, res) => {
  try {
    const merchantId = process.env.PAYHERE_MERCHANT_ID;
    const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET;
    const mode = process.env.PAYHERE_MODE || 'sandbox';

    if (!merchantId || !merchantSecret) {
      return res.status(500).json({
        message: 'PayHere Merchant ID or Secret is missing in .env',
      });
    }

    const {
      orderId,
      amount,
      currency = 'LKR',
      items = 'Order Items',
      firstName,
      lastName,
      email,
      phone,
      address,
      city,
      country = 'Sri Lanka',
    } = req.body;

    if (!orderId || amount === undefined || amount === null) {
      return res
        .status(400)
        .json({ message: 'orderId and amount are required' });
    }

    // PayHere விதிப்படி amount 2 decimal places-இல் இருக்க வேண்டும் (எ.கா: 2704.00)
    const formattedAmount = Number(amount).toFixed(2);
    const hashedSecret = md5Upper(merchantSecret);
    const hash = md5Upper(
      merchantId + orderId + formattedAmount + currency + hashedSecret
    );

    const checkoutUrl =
      mode === 'live'
        ? 'https://www.payhere.lk/pay/checkout'
        : 'https://sandbox.payhere.lk/pay/checkout';

    const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(
      /\/+$/,
      ''
    );
    const backendUrl = (process.env.BACKEND_URL || 'http://localhost:5000').replace(
      /\/+$/,
      ''
    );

    return res.json({
      checkoutUrl,
      payload: {
        merchant_id: merchantId,
        return_url: `${frontendUrl}/order-complete`,
        cancel_url: `${frontendUrl}/checkout?payhere=cancelled`,
        notify_url: `${backendUrl}/api/payhere/notify`,
        order_id: orderId,
        items,
        currency,
        amount: formattedAmount,
        first_name: firstName || 'Customer',
        last_name: lastName || '',
        email: email || '',
        phone: phone || '',
        address: address || '',
        city: city || '',
        country,
        hash,
      },
    });
  } catch (err) {
    console.error('PayHere init error:', err);
    return res.status(500).json({ message: 'Failed to initialize PayHere' });
  }
});

// 2. PayHere Server Callback / Notify endpoint (Live & Server-to-Server Verification)
router.post('/notify', async (req, res) => {
  try {
    const {
      merchant_id,
      order_id,
      payhere_amount,
      payhere_currency,
      status_code,
      md5sig,
    } = req.body;

    const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET || '';
    const localMd5Sig = md5Upper(
      merchant_id +
        order_id +
        payhere_amount +
        payhere_currency +
        status_code +
        md5Upper(merchantSecret)
    );

    if (localMd5Sig === md5sig && String(status_code) === '2') {
      const updatedOrder = await Order.findOneAndUpdate(
        { orderNumber: order_id },
        { paymentStatus: 'Paid' },
        { new: true }
      );

      if (!updatedOrder) {
        console.warn(`PayHere notify: Order not found for ${order_id}`);
      } else {
        console.log(`PayHere payment verified & Paid for Order: ${order_id}`);
      }
    } else {
      console.log(
        `PayHere notify status (${status_code}) for Order: ${order_id}`
      );
    }

    return res.status(200).send('OK');
  } catch (err) {
    console.error('PayHere notify error:', err);
    return res.status(500).send('Error');
  }
});

module.exports = router;