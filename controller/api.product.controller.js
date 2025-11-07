const {productModel} = require('../model/product.model');

//Lấy danh sách và lọc
exports.GetList = async(req, res, next) => {
    let dataRes = {msg: 'ok', data: null};
    let dk = {};
    try {
        //lọc theo tên sp
        if(typeof(req.query.name) != 'undefined') {
            dk.name = new RegExp(req.query.name, 'i');
        }
        //lọc theo giá
        if(typeof(req.query.price) != 'undefined') {
            dk.price = Number(req.query.price);
        }
        //lọc theo cat
        if(typeof(req.query.cat_id) != 'undefined') {
            dk.cat_id = req.query.cat_id;
        }
        let list = await productModel.find(dk).populate('cat_id', 'cat_name');
        dataRes.data = list;
    } catch(error) {
        dataRes.data = null;
        dataRes.msg = error.message;
    }
    res.json(dataRes);
}

//lấy 1 bản ghi
exports.GetOne = async(req, res, next) => {
    let dataRes = {msg: 'ok', data: null};
    try {
        let id = req.params.id;
        let item = await productModel.findById(id);
        dataRes.data = item;
    } catch(error) {
        dataRes.data = null;
        dataRes.msg = error.message;
    }
    res.json(dataRes);
}

//Thêm sản phẩm
exports.Add = async(req, res, next) => {
    let dataRes = {msg: 'ok', data: null};
    try {
        let {name, price, description, cat_id, image} = req.body;
        if(!name || name.length < 2) {
            dataRes.msg = 'Tên sản phẩm phải trên 2 ký tự';
            return res.json(dataRes);
        }
        if(!price || isNaN(price) || price <=0) {
            dataRes.msg = 'Giá sản phẩm không hợp lệ';
            return res.json(dataRes);
        }
        const exit = await productModel.findOne({name: name});
        if(exit) {
            dataRes.msg = 'Sản phẩm đã tồn tại';
            return res.json(dataRes);
        }
        // Nếu có upload file thì ưu tiên lấy đường dẫn public từ file
        if (req.file) {
            // Xây dựng URL tương đối để client truy cập: /uploads/<filename>
            image = '/uploads/' + req.file.filename;
        }
        let objProduct = new productModel({name, price, description, cat_id, image});
        let kq = await objProduct.save();
        dataRes.msg = 'Thêm thành công: ' + kq._id;
        dataRes.data = kq;
    } catch(error) {
        dataRes.data = null;
        dataRes.msg = error.message;
    }
    res.json(dataRes);
}

//Cập nhật
exports.Update = async(req, res, next) => {
    let dataRes = {msg: 'ok', data: null};
    try {
        let id = req.params.id;
        let {name, price, description, cat_id, image} = req.body;
        if(!name || name.length < 2) {
            dataRes.msg = 'Tên sản phẩm phải trên 2 ký tự';
            return res.json(dataRes);
        }
        if(!price || isNaN(price) || price <=0) {
            dataRes.msg = 'Giá sản phẩm không hợp lệ';
            return res.json(dataRes);
        }
        const exist = await productModel.findOne({name: name, _id: {$ne: id}});
        if(exist) {
            dataRes.msg = 'Sản phẩm đã tồn tại';
            return res.json(dataRes);
        }
        // Nếu có upload file thì cập nhật ảnh
        if (req.file) {
            image = '/uploads/' + req.file.filename;
        }
        let kq = await productModel.findByIdAndUpdate(id, {name, price, description, cat_id, image});
        if(!kq) {
            dataRes.msg = 'Không tìm thấy sản phẩm';
            return res.json(dataRes);
        }
        dataRes.msg = 'Cập nhật thành công: ' + kq._id;
        dataRes.data = kq;
    } catch(error) {
        dataRes.data = null;
        dataRes.msg = error.message;
    }
    res.json(dataRes);
}

//Xóa sản phẩm
exports.Delete = async(req, res, next) => {
    let dataRes = {msg: 'ok', data: null};
    try {
        let id = req.params.id;
        let kq = await productModel.findByIdAndDelete(id);
        if(!kq) {
            dataRes.msg = 'Không tìm thấy sản phẩm';
            return res.json(dataRes);
        }
        dataRes.msg = 'Xóa thành công: ' + kq._id;
        dataRes.data = kq;
    } catch(error) {
        dataRes.data = null;
        dataRes.msg = error.message;
    }
    res.json(dataRes);
}