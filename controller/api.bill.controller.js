const {billModel} = require('../model/bill.model');
const {billDetailModel} = require('../model/billDetail.model');

//lấy danh sách và lọc
exports.GetList = async(req, res, next) => {
    let dataRes = {msg: 'ok', data: null};
    let dk = {};
    try {
        if(typeof(req.query.id_user) != 'undefined') {
            dk.id_user = req.query.id_user;
        }
        let list = await billModel.find(dk).populate('id_user', 'username email');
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
        let item = await billModel.findById(id).populate('id_user', 'username email');
        if(!item) {
            dataRes.msg = 'Không tìm thấy đơn hàng';
            return res.json(dataRes);
        }
        dataRes.data = item;
    } catch(error) {
        dataRes.data = null;
        dataRes.msg = error.message;
    }
    res.json(dataRes);
}

//Add 
exports.Add = async(req, res, next) => {
    let dataRes = {msg: 'ok', data: null};
    try {
        let {id_user, total_amount, address} = req.body;
        if(!id_user) {
            dataRes.msg = 'Chưa có thông tin user';
            return res.json(dataRes);
        }
        if(!total_amount || isNaN(total_amount) || total_amount <=0) {
            dataRes.msg = 'Tổng tiền không hợp lệ';
            return res.json(dataRes);
        }
        if(!address || address.length < 5) {
            dataRes.msg = 'Địa chỉ không hợp lệ';
            return res.json(dataRes);
        }
        let objBill = new billModel({id_user, total_amount, address});
        let kq = await objBill.save();
        dataRes.msg = 'Thêm thành công: ' + kq._id;
        dataRes.data = kq;
    } catch(error) {
        dataRes.data = null;
        dataRes.msg = error.message;
    }
    res.json(dataRes);
}

// Danh sách đơn hàng của chính người dùng đang đăng nhập
exports.GetMyOrders = async(req, res, next) => {
    let dataRes = {msg: 'ok', data: null};
    try {
        const userId = req.user && req.user._id;
        if(!userId){
            dataRes.msg = 'Chưa đăng nhập';
            return res.json(dataRes);
        }
        const list = await billModel.find({id_user: userId}).sort({created_date: -1});
        dataRes.data = list;
    } catch (error) {
        dataRes.data = null;
        dataRes.msg = error.message;
    }
    res.json(dataRes);
}

// Chi tiết một đơn hàng (kèm các dòng sản phẩm), chỉ xem được đơn hàng của mình
exports.GetMyOrderDetail = async(req, res, next) => {
    let dataRes = {msg: 'ok', data: null};
    try {
        const userId = req.user && req.user._id;
        const billId = req.params.id;
        if(!userId){
            dataRes.msg = 'Chưa đăng nhập';
            return res.json(dataRes);
        }
        const bill = await billModel.findOne({_id: billId, id_user: userId});
        if(!bill){
            dataRes.msg = 'Không tìm thấy đơn hàng của bạn';
            return res.json(dataRes);
        }
        const details = await billDetailModel.find({id_bill: billId})
            .populate('id_product', 'name price image');
        dataRes.data = {bill, details};
    } catch (error) {
        dataRes.data = null;
        dataRes.msg = error.message;
    }
    res.json(dataRes);
}