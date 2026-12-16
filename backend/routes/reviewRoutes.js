const express = require('express');
const mongoose = require('mongoose');
const Review = require('../models/Review');
const Order = require('../models/Order');
const User = require('../models/User');
const authRoute = require('./auth');

const protect =
  authRoute.protect ||
  authRoute.verifyToken ||
  authRoute.authMiddleware ||
  authRoute;

const router = express.Router();

// Admin Dashboard: எல்லா reviews-உம் (Name, Email, Rating, Comment உடன்)
router.get('/', async (req, res) => {
  try {
    const reviews = await Review.find()
      .populate('productId', 'name')
      .sort({ createdAt: -1 });

    return res.json({ reviews });
  } catch (err) {
    console.error('Error fetching all reviews for admin:', err);
    return res.status(500).json({ message: 'Failed to load reviews' });
  }
});

// Product-க்கான reviews (Public Product Page)
router.get('/product/:productId', async (req, res) => {
  try {
    const { productId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }

    const reviews = await Review.find({ productId })
      .select('productId orderId orderNumber userName rating comment createdAt')
      .sort({ createdAt: -1 });

    const reviewCount = reviews.length;
    const averageRating =
      reviewCount > 0
        ? Number(
            (
              reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) /
              reviewCount
            ).toFixed(1)
          )
        : 0;

    return res.json({
      reviews,
      reviewCount,
      averageRating,
    });
  } catch (err) {
    console.error('Error fetching product reviews:', err);
    return res.status(500).json({ message: 'Failed to load reviews' });
  }
});

// Logged-in user-ன் reviews
router.get('/my-reviews', protect, async (req, res) => {
  try {
    const reviews = await Review.find({ userId: req.user.id }).sort({
      createdAt: -1,
    });
    return res.json({ reviews });
  } catch (err) {
    console.error('Error fetching user reviews:', err);
    return res.status(500).json({ message: 'Failed to load your reviews' });
  }
});

// Delivered order item-க்கு மட்டும் 1-5 star + comment + Name + Email சேமித்தல்
router.post('/', protect, async (req, res) => {
  try {
    const { productId, orderId, rating, comment } = req.body;
    const numericRating = Number(rating);

    if (
      !mongoose.Types.ObjectId.isValid(productId) ||
      !mongoose.Types.ObjectId.isValid(orderId)
    ) {
      return res
        .status(400)
        .json({ message: 'Valid productId and orderId are required.' });
    }

    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return res
        .status(400)
        .json({ message: 'Please select a star rating from 1 to 5.' });
    }

    const trimmedComment = String(comment || '').trim();
    if (!trimmedComment) {
      return res.status(400).json({ message: 'Please enter your review text.' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    const orderOwnerId = String(order.userId || order.user || '');
    if (orderOwnerId && orderOwnerId !== String(req.user.id)) {
      return res
        .status(403)
        .json({ message: 'You are not authorized to review this order.' });
    }

    if (order.orderStatus !== 'Delivered') {
      return res.status(400).json({
        message: 'Reviews can only be submitted after the order is Delivered.',
      });
    }

    const hasPurchasedItem = Array.isArray(order.items)
      ? order.items.some(
          (item) =>
            String(item.productId || item._id || '') === String(productId)
        )
      : false;

    if (!hasPurchasedItem) {
      return res.status(400).json({
        message: 'This product was not found in the selected delivered order.',
      });
    }

    const existingReview = await Review.findOne({
      productId,
      orderId,
      userId: req.user.id,
    });
    if (existingReview) {
      return res.status(400).json({
        message: 'You have already submitted a review for this delivered item.',
      });
    }

    const userDoc = await User.findById(req.user.id).select(
      'name firstName lastName email'
    );
    const resolvedUserName =
      userDoc?.name ||
      [userDoc?.firstName, userDoc?.lastName].filter(Boolean).join(' ') ||
      'Verified Buyer';
    const resolvedUserEmail = String(userDoc?.email || '').trim().toLowerCase();

    if (!resolvedUserEmail) {
      return res.status(400).json({
        message: 'Customer email address is required to submit a review.',
      });
    }

    const createdReview = await Review.create({
      productId,
      orderId,
      orderNumber: order.orderNumber || '',
      userId: req.user.id,
      userName: resolvedUserName,
      userEmail: resolvedUserEmail,
      rating: numericRating,
      comment: trimmedComment,
    });

    return res.status(201).json({
      message: 'Thank you! Your review has been submitted.',
      review: createdReview,
    });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(400).json({
        message: 'You have already submitted a review for this item.',
      });
    }
    console.error('Error creating review:', err);
    return res.status(500).json({ message: 'Server error while saving review.' });
  }
});

// Admin: Bad / inappropriate review-ஐ delete செய்ய
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid review ID' });
    }

    const deleted = await Review.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Review not found' });
    }

    return res.json({ message: 'Review deleted successfully' });
  } catch (err) {
    console.error('Error deleting review:', err);
    return res.status(500).json({ message: 'Failed to delete review' });
  }
});

module.exports = router;