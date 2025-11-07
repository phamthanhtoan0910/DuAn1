var db = require('./db');

const categorySchema = new db.mongoose.Schema(
    {
        cat_name: {type: String, required: true}
    },
    {
        collection: 'Categories'
    }
);
let categoryModel = db.mongoose.model('categoryModel', categorySchema);
module.exports = {categoryModel};