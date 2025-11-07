const {billDetailModel} = require('../model/billDetail.model');

//Lấy danh sách và lọc
exports.GetList = async(req, res, next) => {
    let dataRes = {msg: 'OK', data: null};
    let dk = {};
    try {
        if(typeof(req.query.id_product) != 'undefined') {
            dk.id_product = req.query.id_product;
        }
        if(typeof(req.query.id_bill) != 'undefined') {
            dk.id_bill = req.query.id_bill;
        }
        let list = await billDetailModel.find(dk)
        .populate('id_product', 'name price ')
        .populate('id_bill', 'created_date address total_amount');
        dataRes.data = list;
    } catch(error) {
        dataRes.data = null;
        dataRes.msg = error.message;
    }
    res.json(dataRes);
}

//lấy 1 bản ghi
exports.GetOne = async(req, res, next) => {
    let dataRes = {msg: 'OK', data: null};
    try {
        let id = req.params.id;
        let item = await billDetailModel.findById(id).populate('id_product', 'name price').populate('id_bill', 'created_date address total_amount');
        if(!item) {
            dataRes.msg = 'Không tìm thấy ';
            return res.json(dataRes);
        }
        dataRes.data = item;
    } catch(error) {
        dataRes.data = null;;
        dataRes.msg = error.message;
    }
    res.json(dataRes);
}

//adđ
exports.Add = async(req, res, next) => {
    let dataRes = {msg: 'OK', data: null};
    try {
        let {id_product, id_bill, quantity, price} = req.body;
        if(!id_product) {
            dataRes.msg = 'Chưa có id product';
            return res.json(dataRes);
        }
        if(!id_bill) {
            dataRes.msg = 'chưa có id bill';
            return res.json(dataRes);
        }
        if(!quantity || isNaN(quantity) || quantity <= 0) {
            dataRes.msg = 'Số lượng không hợp lệ';
            return res.json(dataRes);
        }
        if(!price || isNaN(price) || price <= 0) {
            dataRes.msg = 'Giá tiền không hợp lệ';
            return res.json(dataRes);
        }
        let objBillDetail = new billDetailModel({id_product, id_bill, quantity, price});
        let kq = objBillDetail.save();
        dataRes.msg = 'Thêm thành công: ' + kq._id;
        dataRes.data = kq;
    } catch(error) {
        dataRes.data = null;
        dataRes.msg = error.message;
    }
    res.json(dataRes);
}