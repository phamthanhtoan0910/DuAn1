const {categoryModel} = require('../model/category.model');

//lấy danh sách và lọc 
exports.GetList = async(req, res, next) => {
    let dataRes = {msg: 'ok', data: null};
    let dk = {};
    try {
        if(typeof(req.query.cat_name) != 'undefined') {
            dk = {cat_name: new RegExp(req.query.cat_name, 'i')};
        }
    let list = await categoryModel.find(dk);
    dataRes.data = list;
    } catch(error) {
        dataRes.data = null;
       dataRes.msg = error.message;

    }
    res.json(dataRes);
}

//Lấy 1 bản ghi
exports.GetOne = async(req, res, next) => {
    let dataRes = {msg: 'ok', data: null};
    try {
        let id = req.params.id;
        let item = await categoryModel.findById(id);
        dataRes.data = item;
    } catch(error) {
        dataRes.data = null;
       dataRes.msg = error.message;
    }
    res.json(dataRes);
}

//Hàm thêm category
exports.Add = async(req, res, next) => {
    let dataRes = {msg: 'ok', data: null};
    try {
        let {cat_name} = req.body;
        if(!cat_name || cat_name.lenght < 2) {
            dataRes.msg = 'Tên danh mục không hợp lệ';
            return res.json(dataRes);
        }
        const exist = await categoryModel.findOne({cat_name: cat_name});
        if(exist) {
            dataRes.msg = 'Danh mục đã tồn tại';
            return res.json(dataRes);
        }
        let objCategory = new categoryModel({cat_name});
        let kq = await objCategory.save();
        dataRes.msg = 'Thêm thành công: ' + kq._id;
        dataRes.data = kq;
    } catch(error) {
        dataRes.data = null;
       dataRes.msg = error.message;
    }
    res.json(dataRes);
}

//Hàm xóa category
exports.Delete = async(req, res, next) => {
    let dataRes = {msg: 'ok', data: null};
    try {
        let id = req.params.id;
        let kq = await categoryModel.findByIdAndDelete(id);
        if(!kq) {
            dataRes.msg = 'Không tìm thấy danh muc';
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