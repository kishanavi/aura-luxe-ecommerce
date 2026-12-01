const express = require('express');
const router = express.Router();
const Product = require('../models/Product'); // Product Model path சரியாக உள்ளதா எனச் சரிபார்க்கவும்

// 1. ADD NEW PRODUCT (POST)
// URL: http://localhost:5000/api/products/add
router.post('/add', async (req, res) => {
  try {
    const newProduct = new Product(req.body);
    if (Array.isArray(newProduct.colors)) {
      newProduct.markModified('colors');
    }
    const savedProduct = await newProduct.save();
    res.status(201).json({
      success: true,
      message: 'Product added successfully to database!',
      product: savedProduct
    });
  } catch (err) {
    console.error('POST /api/products/add error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to add product',
      error: err.message
    });
  }
});

// 2. GET ALL PRODUCTS (GET)
// URL: http://localhost:5000/api/products/get
router.get('/get', async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.status(200).json(products);
  } catch (err) {
    console.error('GET /api/products/get error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch products',
      error: err.message
    });
  }
});

// 3. UPDATE EXISTING PRODUCT (PUT)
// URL: http://localhost:5000/api/products/update/:id
router.put('/update/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    product.set(req.body);
    if (Array.isArray(product.colors)) {
      product.markModified('colors');
    }

    const updatedProduct = await product.save();

    res.status(200).json({
      success: true,
      message: 'Product updated successfully!',
      product: updatedProduct
    });
  } catch (err) {
    console.error('PUT /api/products/update/:id error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to update product',
      error: err.message
    });
  }
});

// 4. DELETE PRODUCT (DELETE)
// URL: http://localhost:5000/api/products/delete/:id
router.delete('/delete/:id', async (req, res) => {
  try {
    const deletedProduct = await Product.findByIdAndDelete(req.params.id);

    if (!deletedProduct) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully!'
    });
  } catch (err) {
    console.error('DELETE /api/products/delete/:id error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to delete product',
      error: err.message
    });
  }
});

module.exports = router;