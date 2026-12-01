const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    category: { type: String, required: true }, // MEN, WOMEN, etc.
    subCategory: { type: String }, // Shirts, Frocks, Denims, Trousers, Shorts, etc.
    description: { type: String },
    price: { type: Number, required: true },
    isOnSale: { type: Boolean, default: false },
    salePrice: { type: Number, default: 0 },
    isNewArrival: { type: Boolean, default: false },
    sizeGuideImage: { type: String }, // Base64 or URL
    colors: [
      {
        colorName: { type: String, required: true },
        image: { type: String, required: true },
        images: [
          {
            url: { type: String, required: true },
            posX: { type: Number, default: 50 },
            posY: { type: Number, default: 0 },
          },
        ],
        posX: { type: Number, default: 50 },
        posY: { type: Number, default: 0 },
        // Letter sizes (S, M, L, XL, XXL) மற்றும் Number sizes (30, 32, 34, 36, 38, 40)
        // ஆகியவற்றில் ஸ்டாக் இல்லாதவற்றிற்கு 0 போட்டு dynamic object-ஆக சேமிக்கும்
        sizes: { type: mongoose.Schema.Types.Mixed, default: {} },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Product', productSchema);