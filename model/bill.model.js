var db = require('../model/db');

const billSchema = new db.mongoose.Schema(
    {
        created_date: {type: Date, default: Date.now},
        id_user: {type: db.mongoose.Schema.Types.ObjectId, ref: 'userModel', required: true},
        total_amount: {type: Number, required: true},
        address: {type: String, required: true},
    },
    {
        collection: 'Bills'
    }
);

let billModel = db.mongoose.model('billModel', billSchema);
module.exports = {billModel};