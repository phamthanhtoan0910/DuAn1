const { cartModel } = require('../model/cart.model');
const { productModel } = require('../model/product.model');
const { billModel } = require('../model/bill.model');
const { billDetailModel } = require('../model/billDetail.model');

// Lấy giỏ hàng của người dùng hiện tại
exports.GetMyCart = async (req, res) => {
    let dataRes = { msg: 'ok', data: null };
    try {
        const userId = req.user._id;
        let cart = await cartModel.findOne({ userId }).populate('items.productId');
        if (!cart) {
            cart = await cartModel.create({ userId, items: [] });
        }
        dataRes.data = cart;
    } catch (error) {
        dataRes.data = null;
        dataRes.msg = error.message;
    }
    res.json(dataRes);
}

// Thêm sản phẩm vào giỏ
exports.AddItem = async (req, res) => {
    let dataRes = { msg: 'ok', data: null };
    try {
        const userId = req.user._id;
        const { productId, quantity } = req.body;
        if (!productId) {
            dataRes.msg = 'Thiếu productId';
            return res.json(dataRes);
        }
        const qty = Number(quantity) || 1;
        if (qty <= 0) {
            dataRes.msg = 'Số lượng không hợp lệ';
            return res.json(dataRes);
        }

        const product = await productModel.findById(productId);
        if (!product) {
            dataRes.msg = 'Sản phẩm không tồn tại';
            return res.json(dataRes);
        }

        let cart = await cartModel.findOne({ userId });
        if (!cart) {
            cart = await cartModel.create({ userId, items: [] });
        }

        const idx = cart.items.findIndex(i => String(i.productId) === String(productId));
        if (idx >= 0) {
            cart.items[idx].quantity += qty;
        } else {
            cart.items.push({ productId, quantity: qty, priceAtAdd: product.price });
        }
        await cart.save();
        const populated = await cart.populate('items.productId');
        dataRes.data = populated;
        dataRes.msg = 'Đã thêm vào giỏ';
    } catch (error) {
        dataRes.data = null;
        dataRes.msg = error.message;
    }
    res.json(dataRes);
}

// Cập nhật số lượng sản phẩm trong giỏ
exports.UpdateItem = async (req, res) => {
    let dataRes = { msg: 'ok', data: null };
    try {
        const userId = req.user._id;
        const productId = req.params.productId;
        const { quantity } = req.body;
        const qty = Number(quantity);
        if (!productId) {
            dataRes.msg = 'Thiếu productId';
            return res.json(dataRes);
        }
        if (isNaN(qty) || qty <= 0) {
            dataRes.msg = 'Số lượng không hợp lệ';
            return res.json(dataRes);
        }

        const cart = await cartModel.findOne({ userId });
        if (!cart) {
            dataRes.msg = 'Giỏ hàng trống';
            return res.json(dataRes);
        }
        const idx = cart.items.findIndex(i => String(i.productId) === String(productId));
        if (idx < 0) {
            dataRes.msg = 'Sản phẩm không có trong giỏ';
            return res.json(dataRes);
        }
        cart.items[idx].quantity = qty;
        await cart.save();
        const populated = await cart.populate('items.productId');
        dataRes.data = populated;
        dataRes.msg = 'Đã cập nhật số lượng';
    } catch (error) {
        dataRes.data = null;
        dataRes.msg = error.message;
    }
    res.json(dataRes);
}

// Xóa sản phẩm khỏi giỏ
exports.RemoveItem = async (req, res) => {
    let dataRes = { msg: 'ok', data: null };
    try {
        const userId = req.user._id;
        const productId = req.params.productId;
        const cart = await cartModel.findOne({ userId });
        if (!cart) {
            dataRes.msg = 'Giỏ hàng trống';
            return res.json(dataRes);
        }
        const before = cart.items.length;
        cart.items = cart.items.filter(i => String(i.productId) !== String(productId));
        if (cart.items.length === before) {
            dataRes.msg = 'Sản phẩm không có trong giỏ';
            return res.json(dataRes);
        }
        await cart.save();
        const populated = await cart.populate('items.productId');
        dataRes.data = populated;
        dataRes.msg = 'Đã xóa sản phẩm khỏi giỏ';
    } catch (error) {
        dataRes.data = null;
        dataRes.msg = error.message;
    }
    res.json(dataRes);
}

// Tính tổng tiền giỏ hàng
exports.GetSummary = async (req, res) => {
    let dataRes = { msg: 'ok', data: null };
    try {
        const userId = req.user._id;
        const cart = await cartModel.findOne({ userId }).populate('items.productId');
        if (!cart || cart.items.length === 0) {
            dataRes.data = { totalQuantity: 0, totalAmount: 0, items: [] };
            return res.json(dataRes);
        }
        const items = cart.items.map(i => ({
            productId: i.productId._id,
            name: i.productId.name,
            price: i.priceAtAdd,
            quantity: i.quantity,
            lineTotal: i.priceAtAdd * i.quantity
        }));
        const totalAmount = items.reduce((s, x) => s + x.lineTotal, 0);
        const totalQuantity = items.reduce((s, x) => s + x.quantity, 0);
        dataRes.data = { totalQuantity, totalAmount, items };
    } catch (error) {
        dataRes.data = null;
        dataRes.msg = error.message;
    }
    res.json(dataRes);
}

// Đặt hàng từ giỏ: tạo Bill và BillDetails, rồi xóa giỏ
exports.Checkout = async (req, res) => {
    let dataRes = { msg: 'ok', data: null };
    try {
        const userId = req.user._id;
        const { address } = req.body;
        if (!address || address.length < 5) {
            dataRes.msg = 'Địa chỉ không hợp lệ';
            return res.json(dataRes);
        }

        const cart = await cartModel.findOne({ userId }).populate('items.productId');
        if (!cart || cart.items.length === 0) {
            dataRes.msg = 'Giỏ hàng trống';
            return res.json(dataRes);
        }

        // Tính tổng tiền dựa trên priceAtAdd để giữ nhất quán
        const total_amount = cart.items.reduce((sum, i) => sum + (i.priceAtAdd * i.quantity), 0);

        const bill = await billModel.create({ id_user: userId, total_amount, address });

        // Tạo chi tiết đơn hàng
        const details = cart.items.map(i => ({
            id_product: i.productId._id,
            id_bill: bill._id,
            quantity: i.quantity,
            price: i.priceAtAdd
        }));
        await billDetailModel.insertMany(details);

        // Xóa giỏ hàng
        cart.items = [];
        await cart.save();

        dataRes.msg = 'Đặt hàng thành công';
        dataRes.data = { billId: bill._id, total_amount };
    } catch (error) {
        dataRes.data = null;
        dataRes.msg = error.message;
    }
    res.json(dataRes);
}
