const {userModel} = require('../model/user.model');
const {categoryModel} = require('../model/category.model');
const {productModel} = require('../model/product.model');
const {billModel} = require('../model/bill.model');
const {billDetailModel} = require('../model/billDetail.model');
const bcrypt = require('bcrypt');

// Middleware kiểm tra đăng nhập admin
const requireAdmin = (req, res, next) => {
    if (req.session.user && req.session.user.roles.includes('admin')) {
        return next();
    }
    req.flash('error', 'Bạn cần quyền admin để truy cập');
    res.redirect('/admin/login');
};

// Hiển thị trang đăng nhập admin
exports.showLogin = (req, res) => {
    res.render('admin/login', { 
        title: 'Admin Login',
        error: req.flash('error')
    });
};

// Xử lý đăng nhập admin
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;
        
        if (!email || !password) {
            req.flash('error', 'Vui lòng nhập đầy đủ email và mật khẩu');
            return res.redirect('/admin/login');
        }

        const user = await userModel.findByEmailPassword(email, password);
        if (!user || !user.roles.includes('admin')) {
            req.flash('error', 'Email, mật khẩu không đúng hoặc không có quyền admin');
            return res.redirect('/admin/login');
        }

        req.session.user = {
            _id: user._id,
            email: user.email,
            fullName: user.fullName,
            roles: user.roles
        };

        res.redirect('/admin/dashboard');
    } catch (error) {
        console.log(error);
        req.flash('error', 'Email hoặc mật khẩu không đúng');
        res.redirect('/admin/login');
    }
};

// Đăng xuất admin
exports.logout = (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.log(err);
        }
        res.redirect('/admin/login');
    });
};

// Dashboard admin
exports.dashboard = [requireAdmin, async (req, res) => {
    try {
        const totalUsers = await userModel.countDocuments();
        const totalCategories = await categoryModel.countDocuments();
        const totalProducts = await productModel.countDocuments();
        const totalBills = await billModel.countDocuments();
        
        const recentUsers = await userModel.find()
            .sort({ _id: -1 })
            .limit(5)
            .select('email fullName roles');
        
        const recentProducts = await productModel.find()
            .populate('cat_id', 'cat_name')
            .sort({ _id: -1 })
            .limit(5)
            .select('name price image cat_id');

        const recentBills = await billModel.find()
            .populate('id_user', 'email fullName')
            .sort({ _id: -1 })
            .limit(5)
            .select('id_user total_amount created_date');

        res.render('admin/dashboard', {
            title: 'Admin Dashboard',
            user: req.session.user,
            stats: {
                totalUsers,
                totalCategories,
                totalProducts,
                totalBills
            },
            recentUsers,
            recentProducts,
            recentBills
        });
    } catch (error) {
        console.log(error);
        req.flash('error', 'Có lỗi xảy ra khi tải dashboard');
        res.redirect('/admin/login');
    }
}];

// Quản lý người dùng
exports.users = [requireAdmin, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = 10;
        const skip = (page - 1) * limit;
        
        const users = await userModel.find()
            .sort({ _id: -1 })
            .skip(skip)
            .limit(limit)
            .select('email fullName roles createdAt avatarUrl phoneNumber dateOfBirth');
        
        const totalUsers = await userModel.countDocuments();
        const totalPages = Math.ceil(totalUsers / limit);

        res.render('admin/users', {
            title: 'Quản lý người dùng',
            user: req.session.user,
            users,
            currentPage: page,
            totalPages,
            totalUsers
        });
    } catch (error) {
        console.log(error);
        req.flash('error', 'Có lỗi xảy ra khi tải danh sách người dùng');
        res.redirect('/admin/dashboard');
    }
}];

// Cập nhật quyền người dùng
exports.updateUserRole = [requireAdmin, async (req, res) => {
    try {
        const { userId } = req.params;
        const { roles } = req.body;
        
        const user = await userModel.findByIdAndUpdate(
            userId, 
            { roles: Array.isArray(roles) ? roles : [roles] },
            { new: true }
        );
        
        if (!user) {
            return res.status(404).json({ error: 'Không tìm thấy người dùng' });
        }
        
        res.json({ success: true, user });
    } catch (error) {
        console.log(error);
        res.status(500).json({ error: 'Có lỗi xảy ra' });
    }
}];

// Cập nhật thông tin người dùng
exports.updateUser = [requireAdmin, async (req, res) => {
    try {
        const { userId } = req.params;
        const { fullName, phoneNumber, dateOfBirth } = req.body;
        
        console.log('Update user request:', { userId, fullName, phoneNumber, dateOfBirth });
        console.log('Uploaded file:', req.file);
        
        // Lấy thông tin người dùng hiện tại
        const currentUser = await userModel.findById(userId);
        if (!currentUser) {
            return res.status(404).json({ error: 'Không tìm thấy người dùng' });
        }
        
        // Xử lý avatar upload
        let finalAvatarUrl = currentUser.avatarUrl; // Giữ avatar cũ làm mặc định
        if (req.file) {
            // Nếu có file upload mới, sử dụng đường dẫn file đã upload
            finalAvatarUrl = '/uploads/' + req.file.filename;
            console.log('New avatar URL:', finalAvatarUrl);
        }
        
        const user = await userModel.findByIdAndUpdate(
            userId,
            {
                fullName: fullName || currentUser.fullName,
                phoneNumber: phoneNumber || currentUser.phoneNumber,
                dateOfBirth: dateOfBirth || currentUser.dateOfBirth,
                avatarUrl: finalAvatarUrl
            },
            { new: true }
        );
        
        console.log('Updated user:', user);
        res.json({ success: true, user });
    } catch (error) {
        console.log('Error updating user:', error);
        res.status(500).json({ error: 'Có lỗi xảy ra' });
    }
}];

// Quản lý sản phẩm
exports.products = [requireAdmin, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = 10;
        const skip = (page - 1) * limit;
        
        const products = await productModel.find()
            .populate('cat_id', 'cat_name')
            .sort({ _id: -1 })
            .skip(skip)
            .limit(limit);
        
        const categories = await categoryModel.find().select('cat_name');
        const totalProducts = await productModel.countDocuments();
        const totalPages = Math.ceil(totalProducts / limit);

        res.render('admin/products', {
            title: 'Quản lý sản phẩm',
            user: req.session.user,
            products,
            categories,
            currentPage: page,
            totalPages,
            totalProducts
        });
    } catch (error) {
        console.log(error);
        req.flash('error', 'Có lỗi xảy ra khi tải danh sách sản phẩm');
        res.redirect('/admin/dashboard');
    }
}];

// Thêm sản phẩm
exports.addProduct = [requireAdmin, async (req, res) => {
    try {
        const { name, price, description, categoryId, imageUrl } = req.body;
        
        // Xử lý ảnh upload
        let finalImageUrl = '/images/default-product.jpg';
        if (req.file) {
            // Nếu có file upload, sử dụng đường dẫn file đã upload
            finalImageUrl = '/uploads/' + req.file.filename;
        } else if (imageUrl && imageUrl.trim()) {
            // Nếu không có file upload nhưng có URL, sử dụng URL
            finalImageUrl = imageUrl.trim();
        }
        
        const product = new productModel({
            name,
            price: parseFloat(price),
            description,
            cat_id: categoryId,
            image: finalImageUrl
        });
        
        await product.save();
        req.flash('success', 'Thêm sản phẩm thành công');
        res.redirect('/admin/products');
    } catch (error) {
        console.log(error);
        req.flash('error', 'Có lỗi xảy ra khi thêm sản phẩm');
        res.redirect('/admin/products');
    }
}];

// Cập nhật sản phẩm
exports.updateProduct = [requireAdmin, async (req, res) => {
    try {
        const { productId } = req.params;
        const { name, price, description, categoryId, imageUrl } = req.body;
        
        // Lấy sản phẩm hiện tại để giữ ảnh cũ nếu không có ảnh mới
        const currentProduct = await productModel.findById(productId);
        if (!currentProduct) {
            return res.status(404).json({ error: 'Không tìm thấy sản phẩm' });
        }
        
        // Xử lý ảnh upload
        let finalImageUrl = currentProduct.imageUrl; // Giữ ảnh cũ làm mặc định
        if (req.file) {
            // Nếu có file upload mới, sử dụng đường dẫn file đã upload
            finalImageUrl = '/uploads/' + req.file.filename;
        } else if (imageUrl && imageUrl.trim()) {
            // Nếu không có file upload nhưng có URL mới, sử dụng URL
            finalImageUrl = imageUrl.trim();
        }
        
        const product = await productModel.findByIdAndUpdate(
            productId,
            {
                name,
                price: parseFloat(price),
                description,
                cat_id: categoryId,
                image: finalImageUrl
            },
            { new: true }
        );
        
        res.json({ success: true, product });
    } catch (error) {
        console.log(error);
        res.status(500).json({ error: 'Có lỗi xảy ra' });
    }
}];

// Xóa sản phẩm
exports.deleteProduct = [requireAdmin, async (req, res) => {
    try {
        const { productId } = req.params;
        
        const product = await productModel.findByIdAndDelete(productId);
        
        if (!product) {
            return res.status(404).json({ error: 'Không tìm thấy sản phẩm' });
        }
        
        res.json({ success: true });
    } catch (error) {
        console.log(error);
        res.status(500).json({ error: 'Có lỗi xảy ra' });
    }
}];

// Quản lý hóa đơn
exports.bills = [requireAdmin, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = 10;
        const skip = (page - 1) * limit;
        
        const bills = await billModel.find()
            .populate('id_user', 'email fullName')
            .sort({ _id: -1 })
            .skip(skip)
            .limit(limit);
        
        const totalBills = await billModel.countDocuments();
        const totalPages = Math.ceil(totalBills / limit);

        res.render('admin/bills', {
            title: 'Quản lý hóa đơn',
            user: req.session.user,
            bills,
            currentPage: page,
            totalPages,
            totalBills
        });
    } catch (error) {
        console.log(error);
        req.flash('error', 'Có lỗi xảy ra khi tải danh sách hóa đơn');
        res.redirect('/admin/dashboard');
    }
}];

// Chi tiết hóa đơn
exports.billDetail = [requireAdmin, async (req, res) => {
    try {
        const { billId } = req.params;
        
        const bill = await billModel.findById(billId)
            .populate('id_user', 'email fullName');
        
        const billDetails = await billDetailModel.find({ id_bill: billId })
            .populate('id_product', 'name price image');
        
        if (!bill) {
            req.flash('error', 'Không tìm thấy hóa đơn');
            return res.redirect('/admin/bills');
        }

        res.render('admin/bill-detail', {
            title: 'Chi tiết hóa đơn',
            user: req.session.user,
            bill,
            billDetails
        });
    } catch (error) {
        console.log(error);
        req.flash('error', 'Có lỗi xảy ra khi tải chi tiết hóa đơn');
        res.redirect('/admin/bills');
    }
}];

// Quản lý danh mục
exports.categories = [requireAdmin, async (req, res) => {
    try {
        const categories = await categoryModel.find().sort({ _id: -1 });

        res.render('admin/categories', {
            title: 'Quản lý danh mục',
            user: req.session.user,
            categories
        });
    } catch (error) {
        console.log(error);
        req.flash('error', 'Có lỗi xảy ra khi tải danh sách danh mục');
        res.redirect('/admin/dashboard');
    }
}];

// Thêm danh mục
exports.addCategory = [requireAdmin, async (req, res) => {
    try {
        const { name } = req.body;
        
        const category = new categoryModel({
            cat_name: name
        });
        
        await category.save();
        req.flash('success', 'Thêm danh mục thành công');
        res.redirect('/admin/categories');
    } catch (error) {
        console.log(error);
        req.flash('error', 'Có lỗi xảy ra khi thêm danh mục');
        res.redirect('/admin/categories');
    }
}];

// Cập nhật danh mục
exports.updateCategory = [requireAdmin, async (req, res) => {
    try {
        const { categoryId } = req.params;
        const { name } = req.body;
        
        const category = await categoryModel.findByIdAndUpdate(
            categoryId,
            { cat_name: name },
            { new: true }
        );
        
        if (!category) {
            return res.status(404).json({ error: 'Không tìm thấy danh mục' });
        }
        
        res.json({ success: true, category });
    } catch (error) {
        console.log(error);
        res.status(500).json({ error: 'Có lỗi xảy ra' });
    }
}];

// Xóa danh mục
exports.deleteCategory = [requireAdmin, async (req, res) => {
    try {
        const { categoryId } = req.params;
        
        const category = await categoryModel.findByIdAndDelete(categoryId);
        
        if (!category) {
            return res.status(404).json({ error: 'Không tìm thấy danh mục' });
        }
        
        res.json({ success: true });
    } catch (error) {
        console.log(error);
        res.status(500).json({ error: 'Có lỗi xảy ra' });
    }
}];

