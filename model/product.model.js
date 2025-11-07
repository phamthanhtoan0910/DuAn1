var db = require('./db');

const productSchema = new db.mongoose.Schema(
    {
        name: {type: String, required: true},
        price: {type: Number, required: true},
        description: {type: String, required: true},
        cat_id: {type: db.mongoose.Schema.Types.ObjectId, ref: 'categoryModel', required: true},
        image: {type: String, required: true}
    },
    {
        collection: 'Products'
    }
);
 let productModel = db.mongoose.model('productModel', productSchema);
 module.exports = {productModel};