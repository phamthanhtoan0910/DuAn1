var db = require('./db');

const cartItemSchema = new db.mongoose.Schema({
    productId: { type: db.mongoose.Schema.Types.ObjectId, ref: 'productModel', required: true },
    quantity: { type: Number, required: true, min: 1 },
    priceAtAdd: { type: Number, required: true },
}, { _id: false });

const cartSchema = new db.mongoose.Schema({
    userId: { type: db.mongoose.Schema.Types.ObjectId, ref: 'userModel', required: true, unique: true },
    items: { type: [cartItemSchema], default: [] },
    updatedAt: { type: Date, default: Date.now },
}, { collection: 'Carts' });

cartSchema.pre('save', function(next){
    this.updatedAt = new Date();
    next();
});

// Kiểm tra xem model đã tồn tại chưa
const cartModel = db.mongoose.models.cartModel || db.mongoose.model('cartModel', cartSchema);

module.exports = { cartModel };
