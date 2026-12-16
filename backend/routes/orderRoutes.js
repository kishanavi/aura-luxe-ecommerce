const router = require('express').Router();
const jwt = require('jsonwebtoken');
const Order = require('../models/Order');
const Product = require('../models/Product');
const {
  sendOrderConfirmationEmail,
  sendOrderStatusUpdateEmail,
} = require('../utils/sendOrderEmail');

const JWT_SECRET = process.env.JWT_SECRET || 'secretkey123';

const verifyToken = (req, res, next) => {
  const token = req.header('Authorization');
  if (!token) {
    return res.status(401).json({ message: 'Access Denied! Please login first.' });
  }

  try {
    const verified = jwt.verify(token.replace('Bearer ', ''), JWT_SECRET);
    req.user = verified;
    next();
  } catch (err) {
    return res.status(400).json({ message: 'Invalid Token!' });
  }
};

const verifyAdmin = (req, res, next) => {
  verifyToken(req, res, () => {
    if (req.user?.role !== 'admin') {
      return res.status(403).json({ message: 'Access Denied! Admins only.' });
    }
    next();
  });
};

// Helper: Deduct product stock by color & size safely
async function deductStockForOrderItems(items = []) {
  for (const item of items) {
    const prodId = item.productId || item._id;
    const qtyToDeduct = Math.max(0, Number(item.quantity) || 1);
    if (!prodId || qtyToDeduct <= 0) continue;

    try {
      const product = await Product.findById(prodId);
      if (!product || !Array.isArray(product.colors) || product.colors.length === 0) {
        continue;
      }

      const targetColorName = String(item.color || item.colorName || '').trim().toLowerCase();
      let colorIdx = -1;

      if (targetColorName) {
        colorIdx = product.colors.findIndex(
          (c) => String(c.colorName || '').trim().toLowerCase() === targetColorName
        );
      }
      if (colorIdx === -1) {
        colorIdx = 0;
      }

      const colorObj = product.colors[colorIdx];
      const sizesObj =
        colorObj.sizes && typeof colorObj.sizes === 'object'
          ? { ...(colorObj.sizes.toObject ? colorObj.sizes.toObject() : colorObj.sizes) }
          : {};

      const sizeKeys = Object.keys(sizesObj);
      const targetSize = String(item.size || item.selectedSize || '').trim();
      const matchedSizeKey =
        sizeKeys.find((k) => k.toLowerCase() === targetSize.toLowerCase()) ||
        (sizeKeys.length > 0 ? sizeKeys[0] : null);

      if (matchedSizeKey) {
        const currentQty = Math.max(0, Number(sizesObj[matchedSizeKey]) || 0);
        sizesObj[matchedSizeKey] = Math.max(0, currentQty - qtyToDeduct);
        product.colors[colorIdx].sizes = sizesObj;
        product.markModified('colors');
        await product.save();
      }
    } catch (stockErr) {
      console.error('Error deducting stock for item:', item.name || prodId, stockErr.message);
    }
  }
}

// Helper: Restore product stock when an order is cancelled
async function restoreStockForOrderItems(items = []) {
  for (const item of items) {
    const prodId = item.productId || item._id;
    const qtyToRestore = Math.max(0, Number(item.quantity) || 1);
    if (!prodId || qtyToRestore <= 0) continue;

    try {
      const product = await Product.findById(prodId);
      if (!product || !Array.isArray(product.colors) || product.colors.length === 0) {
        continue;
      }

      const targetColorName = String(item.color || item.colorName || '').trim().toLowerCase();
      let colorIdx = -1;

      if (targetColorName) {
        colorIdx = product.colors.findIndex(
          (c) => String(c.colorName || '').trim().toLowerCase() === targetColorName
        );
      }
      if (colorIdx === -1) {
        colorIdx = 0;
      }

      const colorObj = product.colors[colorIdx];
      const sizesObj =
        colorObj.sizes && typeof colorObj.sizes === 'object'
          ? { ...(colorObj.sizes.toObject ? colorObj.sizes.toObject() : colorObj.sizes) }
          : {};

      const sizeKeys = Object.keys(sizesObj);
      const targetSize = String(item.size || item.selectedSize || '').trim();
      const matchedSizeKey =
        sizeKeys.find((k) => k.toLowerCase() === targetSize.toLowerCase()) ||
        (sizeKeys.length > 0 ? sizeKeys[0] : null);

      if (matchedSizeKey) {
        const currentQty = Math.max(0, Number(sizesObj[matchedSizeKey]) || 0);
        sizesObj[matchedSizeKey] = currentQty + qtyToRestore;
        product.colors[colorIdx].sizes = sizesObj;
        product.markModified('colors');
        await product.save();
      }
    } catch (stockErr) {
      console.error('Error restoring stock for item:', item.name || prodId, stockErr.message);
    }
  }
}

// 1. CREATE ORDER & SEND CONFIRMATION EMAIL (COD immediately; CARD once Paid)
router.post('/', verifyToken, async (req, res) => {
  try {
    const {
      items,
      shippingAddress,
      paymentMethod,
      paymentStatus,
      cardLast4,
      subtotal,
      discount = 0,
      shippingFee = 0,
      total,
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Order items are required.' });
    }

    const streetValue = (
      shippingAddress?.street ||
      shippingAddress?.address ||
      ''
    ).trim();

    if (
      !shippingAddress ||
      !shippingAddress.firstName ||
      !streetValue ||
      !shippingAddress.city ||
      !shippingAddress.phone
    ) {
      return res.status(400).json({
        message: 'Complete shipping address details (firstName, street/address, city, phone) are required.',
      });
    }

    const customerEmail = (shippingAddress.email || req.body.email || '').trim();
    if (!customerEmail) {
      return res.status(400).json({ message: 'Customer email is required for order confirmation.' });
    }

    const rawMethod = String(paymentMethod || 'cod').trim().toUpperCase();
    const normalizedMethod = rawMethod === 'CARD' ? 'CARD' : 'COD';

    const normalizedPaymentStatus =
      paymentStatus || (normalizedMethod === 'CARD' ? 'Paid' : 'Pending');

    // சுருக்கமான Order Number: ORD-0001, ORD-0002 ...
    const existingCount = await Order.countDocuments();
    const nextNum = existingCount + 1;
    let orderNumber = `ORD-${String(nextNum).padStart(4, '0')}`;
    const duplicateExists = await Order.exists({ orderNumber });
    if (duplicateExists) {
      orderNumber = `ORD-${String(nextNum + Math.floor(10 + Math.random() * 89)).padStart(4, '0')}`;
    }

    const newOrder = new Order({
      orderNumber,
      userId: req.user.id,
      customerEmail,
      items,
      shippingAddress: {
        firstName: shippingAddress.firstName.trim(),
        lastName: (shippingAddress.lastName || '').trim(),
        email: customerEmail,
        phone: shippingAddress.phone.trim(),
        street: streetValue,
        address: (shippingAddress.address || streetValue).trim(),
        apartment: (shippingAddress.apartment || '').trim(),
        city: shippingAddress.city.trim(),
        postalCode: (shippingAddress.postalCode || '').trim(),
        country: shippingAddress.country || 'Sri Lanka',
      },
      paymentMethod: normalizedMethod,
      paymentStatus: normalizedPaymentStatus,
      cardLast4: normalizedMethod === 'CARD' ? String(cardLast4 || '').slice(-4) : '',
      orderStatus: 'Placed',
      subtotal: Number(subtotal),
      discount: Number(discount) || 0,
      shippingFee: Number(shippingFee) || 0,
      total: Number(total),
    });

    const savedOrder = await newOrder.save();

    // ஆர்டர் சேமிக்கப்பட்டதும் Products stock count-ஐக் குறைக்கிறோம்
    await deductStockForOrderItems(savedOrder.items);

    let emailSent = false;
    const isCardOrder = normalizedMethod === 'CARD';
    const isPaymentCompleted = normalizedPaymentStatus === 'Paid';

    if (!isCardOrder || isPaymentCompleted) {
      try {
        emailSent = await sendOrderConfirmationEmail(savedOrder);
        if (emailSent) {
          savedOrder.emailSent = true;
          await savedOrder.save();
        }
      } catch (emailErr) {
        console.error('Failed to send order confirmation email:', emailErr.message);
      }
    }

    return res.status(201).json({
      message: 'Order placed successfully!',
      order: savedOrder,
      emailSent,
    });
  } catch (err) {
    console.error('Error creating order:', err);
    return res.status(500).json({ message: 'Failed to create order', error: err.message });
  }
});

// 2. GET LOGGED-IN USER'S ORDERS
router.get('/my-orders', verifyToken, async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user.id }).sort({ createdAt: -1 });
    return res.status(200).json({ orders });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch orders', error: err.message });
  }
});

// GET ALL ORDERS (For Admin Table View)
router.get('/', verifyAdmin, async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    return res.status(200).json({ orders });
  } catch (err) {
    console.error('Error fetching all orders:', err);
    return res.status(500).json({ message: 'Failed to fetch orders', error: err.message });
  }
});

// 3. GET SINGLE ORDER PAYMENT STATUS BY ORDER NUMBER
router.get('/status/:orderNumber', verifyToken, async (req, res) => {
  try {
    const { orderNumber } = req.params;
    const foundOrder = await Order.findOne({
      orderNumber,
      userId: req.user.id,
    }).select('orderNumber paymentStatus orderStatus');

    if (!foundOrder) {
      return res.status(404).json({ message: 'Order not found' });
    }

    return res.status(200).json({
      orderNumber: foundOrder.orderNumber,
      paymentStatus: foundOrder.paymentStatus,
      orderStatus: foundOrder.orderStatus,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to check order status', error: err.message });
  }
});

const VALID_ORDER_STATUSES = [
  'Placed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const ALLOWED_NEXT_STATUSES = {
  Placed: ['Placed', 'Shipped', 'Cancelled'],
  Shipped: ['Shipped', 'Out for Delivery', 'Cancelled'],
  'Out for Delivery': ['Out for Delivery', 'Delivered', 'Cancelled'],
  Delivered: ['Delivered'],
  Cancelled: ['Cancelled'],
};

// 4. UPDATE ORDER SHIPPING STATUS (Admin / API) & SEND STATUS EMAIL
router.patch('/:orderId/status', verifyAdmin, async (req, res) => {
  try {
    const { orderStatus } = req.body;

    if (!VALID_ORDER_STATUSES.includes(orderStatus)) {
      return res.status(400).json({
        message: `Invalid orderStatus. Allowed values: ${VALID_ORDER_STATUSES.join(', ')}`,
      });
    }

    const existingOrder = await Order.findById(req.params.orderId);
    if (!existingOrder) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const currentStatus = existingOrder.orderStatus || 'Placed';
    const allowedOptions = ALLOWED_NEXT_STATUSES[currentStatus] || [currentStatus];

    if (!allowedOptions.includes(orderStatus)) {
      return res.status(400).json({
        message: `Cannot change status from "${currentStatus}" to "${orderStatus}". Allowed: ${allowedOptions.join(', ')}`,
      });
    }

    const updateFields = { orderStatus };
    if (orderStatus === 'Delivered' && String(existingOrder.paymentMethod || '').toUpperCase() === 'COD') {
      updateFields.paymentStatus = 'Paid';
    }

    const updatedOrder = await Order.findByIdAndUpdate(
      req.params.orderId,
      updateFields,
      { new: true }
    );

    if (currentStatus !== 'Cancelled' && orderStatus === 'Cancelled') {
      await restoreStockForOrderItems(existingOrder.items);
    }

    let statusEmailSent = false;
    if (currentStatus !== orderStatus) {
      try {
        statusEmailSent = await sendOrderStatusUpdateEmail(updatedOrder, currentStatus);
      } catch (emailErr) {
        console.error('Failed to send status update email:', emailErr.message);
      }
    }

    return res.status(200).json({
      message: 'Order shipping status updated successfully',
      order: updatedOrder,
      statusEmailSent,
    });
  } catch (err) {
    console.error('Error updating order status:', err);
    return res.status(500).json({
      message: 'Failed to update order status',
      error: err.message,
    });
  }
});

// PROCESS CANCELLATION REQUEST (Approve / Reject)
router.patch('/:orderId/cancellation', verifyAdmin, async (req, res) => {
  try {
    const { action } = req.body;

    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({
        message: "Invalid action. Use 'approve' or 'reject'.",
      });
    }

    const order = await Order.findById(req.params.orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const previousStatus = order.orderStatus || 'Placed';
    const wasCancelled = previousStatus === 'Cancelled';

    if (action === 'approve') {
      order.orderStatus = 'Cancelled';
      order.cancellationStatus = 'Approved';
      order.cancellationRequest = false;
    } else {
      order.cancellationStatus = 'Rejected';
      order.cancellationRequest = false;
    }

    const updatedOrder = await order.save();

    if (action === 'approve' && !wasCancelled) {
      await restoreStockForOrderItems(order.items);
    }

    if (action === 'approve' && !wasCancelled) {
      try {
        await sendOrderStatusUpdateEmail(updatedOrder, previousStatus);
      } catch (emailErr) {
        console.error('Failed to send cancellation email:', emailErr.message);
      }
    }

    return res.status(200).json({
      message:
        action === 'approve'
          ? 'Order cancellation approved.'
          : 'Order cancellation request rejected.',
      order: updatedOrder,
    });
  } catch (err) {
    console.error('Error processing cancellation:', err);
    return res.status(500).json({
      message: 'Failed to process cancellation request',
      error: err.message,
    });
  }
});

const VALID_PAYMENT_STATUSES = ['Pending', 'Paid', 'Failed'];

// UPDATE ORDER PAYMENT STATUS & SEND CONFIRMATION WHEN PAID
router.patch('/:orderId/payment-status', verifyAdmin, async (req, res) => {
  try {
    const { paymentStatus } = req.body;

    if (!VALID_PAYMENT_STATUSES.includes(paymentStatus)) {
      return res.status(400).json({
        message: `Invalid paymentStatus. Allowed values: ${VALID_PAYMENT_STATUSES.join(', ')}`,
      });
    }

    const updatedOrder = await Order.findByIdAndUpdate(
      req.params.orderId,
      { paymentStatus },
      { new: true }
    );

    if (!updatedOrder) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (paymentStatus === 'Paid' && !updatedOrder.emailSent) {
      try {
        const sent = await sendOrderConfirmationEmail(updatedOrder);
        if (sent) {
          updatedOrder.emailSent = true;
          await updatedOrder.save();
        }
      } catch (emailErr) {
        console.error('Failed to send confirmation email after payment:', emailErr.message);
      }
    }

    return res.status(200).json({
      message: 'Order payment status updated successfully',
      order: updatedOrder,
    });
  } catch (err) {
    console.error('Error updating payment status:', err);
    return res.status(500).json({
      message: 'Failed to update payment status',
      error: err.message,
    });
  }
});

module.exports = router;