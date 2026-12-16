const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const payhereRoutes = require('./routes/payhereRoutes');
const adminUserRoutes = require('./routes/adminUserRoutes');
const newsletterRoutes = require('./routes/newsletterRoutes');

require('dotenv').config();

const app = express();

// Allowed Origins (Local dev + Live frontend)
const allowedOrigins = [
  'http://localhost:5173',
  'https://aura-luxe-ecommerce-omega.vercel.app',
  'https://demo-ecommerce.navicode.cloud',
  process.env.FRONTEND_URL,
].filter(Boolean);

// Middleware
app.use(
  cors({
    origin: function (origin, callback) {
      // Postman, curl அல்லது server-to-server requests (origin இல்லாதவை) அனுமதிக்க
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ limit: '100mb', extended: true, parameterLimit: 50000 }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payhere', payhereRoutes);
app.use('/api/reviews', require('./routes/reviewRoutes'));
app.use('/api/admin/users', adminUserRoutes);
app.use('/api/newsletter', newsletterRoutes);

// Health check route (server உயிரோடு இருக்கிறதா என்று எளிதாகச் சரிபார்க்க)
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Backend server is running' });
});

// Database Connection
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/fashion-ecommerce';

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log('MongoDB Connected Successfully!');
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Database connection error:', err);
  });