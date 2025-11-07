var express = require('express');
var router = express.Router();
var adminCtrl = require('../controller/admin.controller');
var { upload, handleUploadError } = require('../middleware/upload');

// Route chính cho admin - redirect đến login
router.get('/', (req, res) => {
    res.redirect('/admin/login');
});


// Đăng nhập admin
router.get('/login', adminCtrl.showLogin);
router.post('/login', adminCtrl.login);
router.get('/logout', adminCtrl.logout);

// Dashboard
router.get('/dashboard', adminCtrl.dashboard);

// Quản lý người dùng
router.get('/users', adminCtrl.users);
router.put('/users/:userId/roles', adminCtrl.updateUserRole);
router.put('/users/:userId', upload.single('avatar'), handleUploadError, adminCtrl.updateUser);

// Quản lý sản phẩm
router.get('/products', adminCtrl.products);
router.post('/products', upload.single('productImage'), handleUploadError, adminCtrl.addProduct);
router.put('/products/:productId', upload.single('productImage'), handleUploadError, adminCtrl.updateProduct);
router.delete('/products/:productId', adminCtrl.deleteProduct);

// Quản lý hóa đơn
router.get('/bills', adminCtrl.bills);
router.get('/bills/:billId', adminCtrl.billDetail);

// Quản lý danh mục
router.get('/categories', adminCtrl.categories);
router.post('/categories', adminCtrl.addCategory);
router.put('/categories/:categoryId', adminCtrl.updateCategory);
router.delete('/categories/:categoryId', adminCtrl.deleteCategory);

module.exports = router;

