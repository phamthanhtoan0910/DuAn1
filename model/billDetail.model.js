var db = require('./db');

const billDetailSchema = new db.mongoose.Schema(
    {
        id_product: {type: db.mongoose.Schema.ObjectId, ref: 'productModel', required: true},
        id_bill: {type: db.mongoose.Schema.Types.ObjectId, ref: 'billModel', required: true},
        quantity: {type: Number, required: true},
        price: {type: Number, required: true}
    },
    {
        collection: 'BillDetails'
    }
);

let billDetailModel = db.mongoose.model('billDetailModel', billDetailSchema);
module.exports = {billDetailModel};