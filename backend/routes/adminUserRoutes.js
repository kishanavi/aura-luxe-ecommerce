const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const Order = require('../models/Order');

const router = express.Router();

// 1. எல்லா registered customers + அவர்களின் phone, address, order count
router.get('/', async (req, res) => {
  try {
    const customers = await User.find({ role: { $ne: 'admin' } })
      .select('-password')
      .sort({ createdAt: -1 })
      .lean();

    const orders = await Order.find()
      .select('userId customerEmail shippingAddress total orderStatus createdAt')
      .sort({ createdAt: -1 })
      .lean();

    const enrichedUsers = customers.map((u) => {
      const userOrders = orders.filter(
        (o) =>
          (o.userId && String(o.userId) === String(u._id)) ||
          (o.customerEmail &&
            u.email &&
            o.customerEmail.toLowerCase() === u.email.toLowerCase())
      );

      const savedDefaultAddr =
        (Array.isArray(u.addresses) &&
          (u.addresses.find((a) => a.isDefault) || u.addresses[0])) ||
        null;

      const latestOrderAddr = userOrders[0]?.shippingAddress || null;

      const resolvedPhone =
        u.phone ||
        savedDefaultAddr?.phone ||
        latestOrderAddr?.phone ||
        '';

      const resolvedAddress = savedDefaultAddr
        ? {
            label: savedDefaultAddr.label || 'Saved',
            street: savedDefaultAddr.street || '',
            city: savedDefaultAddr.city || '',
            postalCode: savedDefaultAddr.postalCode || '',
            country: 'Sri Lanka',
          }
        : latestOrderAddr
        ? {
            label: 'Last Order',
            street: latestOrderAddr.street || latestOrderAddr.address || '',
            city: latestOrderAddr.city || '',
            postalCode: latestOrderAddr.postalCode || '',
            country: latestOrderAddr.country || 'Sri Lanka',
          }
        : null;

      const totalSpent = userOrders
        .filter((o) => o.orderStatus !== 'Cancelled')
        .reduce((sum, o) => sum + (Number(o.total) || 0), 0);

      return {
        ...u,
        resolvedPhone,
        resolvedAddress,
        orderCount: userOrders.length,
        totalSpent,
      };
    });

    return res.json({ users: enrichedUsers });
  } catch (err) {
    console.error('Error fetching registered users:', err);
    return res.status(500).json({ message: 'Failed to load customer accounts' });
  }
});

// 2. ஒரு customer-இன் முழு details + order history
router.get('/:id/orders', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid customer ID' });
    }

    const customer = await User.findById(id).select('-password').lean();
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    const orders = await Order.find({
      $or: [
        { userId: customer._id },
        { customerEmail: new RegExp(`^${customer.email}$`, 'i') },
      ],
    })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ customer, orders });
  } catch (err) {
    console.error('Error fetching customer orders:', err);
    return res.status(500).json({ message: 'Failed to load order history' });
  }
});

// 3. Account Block / Unblock
router.patch('/:id/block', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid customer ID' });
    }

    const { isBlocked, blockedReason = '' } = req.body;
    const user = await User.findById(id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    if (user.role === 'admin') {
      return res.status(400).json({ message: 'Admin account cannot be blocked.' });
    }

    const nextState = typeof isBlocked === 'boolean' ? isBlocked : !user.isBlocked;
    user.isBlocked = nextState;
    user.blockedReason = nextState ? String(blockedReason || '').trim() : '';
    user.blockedAt = nextState ? new Date() : null;

    await user.save();

    return res.json({
      message: nextState
        ? `${user.name} account has been blocked.`
        : `${user.name} account has been unblocked.`,
      user,
    });
  } catch (err) {
    console.error('Error updating block status:', err);
    return res.status(500).json({ message: 'Failed to update account status' });
  }
});

module.exports = router;