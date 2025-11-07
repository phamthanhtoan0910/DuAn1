var express = require('express');
var router = express.Router();

var userCtrl = require('../controller/api.user.controller');
var categoryCtrl = require('../controller/api.category.controller');
var productCtrl = require('../controller/api.product.controller');
var billCtrl = require('../controller/api.bill.controller');
var billDetailCtrl = require('../controller/api.billDetail.controller');
var cartCtrl = require('../controller/api.cart.controller');
//Xác thực
var mdw = require('../middleware/api.auth')
var {checkRole} = require('../middleware/api.checkRole')
var { upload, handleUploadError, logUpload } = require('../middleware/upload');

//User 
router.post('/login', userCtrl.Login);
router.post('/register', userCtrl.Register);
//đổi user với email
router.put('/users/me', mdw.api_auth, userCtrl.UpdateMe);
//đổi mật khẩu
router.put('/users/me/password', mdw.api_auth, userCtrl.ChangePassword);
//cập nhật profile (hỗ trợ upload avatar file field: avatar)
router.put('/users/me/profile', mdw.api_auth, upload.single('avatar'), logUpload, handleUploadError, userCtrl.CompleteProfile);
//caaph nhật quyền
router.put('/users/:id/roles', mdw.api_auth, checkRole('admin'), userCtrl.UpdateRoles);


//Category
// Xem danh sách không cần token
router.get('/categories', categoryCtrl.GetList);
// Xem chi tiết yêu cầu token (có thể điều chỉnh theo yêu cầu)
router.get('/categories/:id', mdw.api_auth, checkRole('user', 'admin'), categoryCtrl.GetOne);
router.post('/categories', mdw.api_auth, checkRole('admin'), categoryCtrl.Add);
router.delete('/categories/:id', mdw.api_auth, checkRole('admin'), categoryCtrl.Delete);

//Product
// Xem danh sách không cần token
router.get('/products', productCtrl.GetList);
router.get('/products/:id', mdw.api_auth, checkRole('user', 'admin'), productCtrl.GetOne);
// Thêm/sửa có upload ảnh file field: image
router.post('/products', mdw.api_auth, checkRole('admin'), upload.single('image'), handleUploadError, productCtrl.Add);
router.put('/products/:id', mdw.api_auth, checkRole('admin'), upload.single('image'), handleUploadError, productCtrl.Update);
router.delete('/products/:id', mdw.api_auth, checkRole('admin'), productCtrl.Delete);

//Bill
router.get('/bills', mdw.api_auth, checkRole('user', 'admin'), billCtrl.GetList);
router.get('/bills/:id', mdw.api_auth, checkRole('user', 'admin'), billCtrl.GetOne);
router.post('/bills', mdw.api_auth, checkRole('user', 'admin'), billCtrl.Add);
// My Orders
router.get('/my/orders', mdw.api_auth, checkRole('user','admin'), billCtrl.GetMyOrders);
router.get('/my/orders/:id', mdw.api_auth, checkRole('user','admin'), billCtrl.GetMyOrderDetail);

//Bill Detail
router.get('/billdetails', mdw.api_auth, checkRole('user', 'admin'), billDetailCtrl.GetList);
router.get('/billdetails/:id', mdw.api_auth, checkRole('user', 'admin'), billDetailCtrl.GetOne);
router.post('/billdetails', mdw.api_auth, checkRole('user', 'admin'), billDetailCtrl.Add);

// Cart
router.get('/cart', mdw.api_auth, checkRole('user','admin'), cartCtrl.GetMyCart);
//Thêm sản phẩm vào giỏ hàng
router.post('/cart/items', mdw.api_auth, checkRole('user','admin'), cartCtrl.AddItem);
// thêm hoặc giảm sản phẩm
router.put('/cart/items/:productId', mdw.api_auth, checkRole('user','admin'), cartCtrl.UpdateItem);
//xóa sản phẩm
router.delete('/cart/items/:productId', mdw.api_auth, checkRole('user','admin'), cartCtrl.RemoveItem);
// Xem tổng tiền
router.get('/cart/summary', mdw.api_auth, checkRole('user','admin'), cartCtrl.GetSummary);
//thanh toán
router.post('/cart/checkout', mdw.api_auth, checkRole('user','admin'), cartCtrl.Checkout);


module.exports = router;