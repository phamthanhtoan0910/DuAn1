var {userModel} = require('../model/user.model');
const bcrypt = require('bcrypt');

exports.Login = async (req, res, next) => {
    try {
        const email = req.body.email;
        if(!email) {
            return res.status(400).json({error: 'Email là bắt buộc'});
        }
        const user = await userModel.findByEmailPassword(email, req.body.password);
        if(!user) {
            return res.status(401).json({error: 'Sai thông tin đăng nhập'});
        }
        const token = await userModel.makeAuthToken(user);
        return res.status(200).json({user, token});
    } catch (error) {
        console.log(error);
        return res.status(400).json({error: error.message});
    }
}

exports.Register = async(req, res, next) => {
    try {
        // Kiểm tra email đã tồn tại 
        const existingUser = await userModel.findOne({ email: req.body.email });
        if (existingUser) return res.status(400).json({ error: 'Email đã tồn tại' });
        
        // Kiểm tra email và password có được cung cấp
        if(!req.body.email || !req.body.password) {
            return res.status(400).json({ error: 'Email và password là bắt buộc' });
        }
        
        const salt = await bcrypt.genSalt(10);
        const user = new userModel({
            email: req.body.email,
            password: await bcrypt.hash(req.body.password, salt),
            fullName: req.body.fullName || '',
            dateOfBirth: req.body.dateOfBirth || '',
            phoneNumber: req.body.phoneNumber || '',
            avatarUrl: req.body.avatarUrl || '',
            roles: ['user']
        });
        
        const token = await userModel.makeAuthToken(user);
        let new_u = await user.save();
        return res.status(201).json({user: new_u, token});
    } catch(error) {
        console.log(error);
       return res.status(400).json({error: error.message});
    }
}

// Cập nhật thông tin người dùng hiện tại (chỉ email)
exports.UpdateMe = async(req, res, next) => {
    try {
        const userId = req.user && req.user._id;
        if(!userId) {
            return res.status(401).json({error: 'Chưa đăng nhập'});
        }
        const {email} = req.body;
        const update = {};
        if(typeof(email) !== 'undefined') update.email = email;

        // Kiểm tra trùng email nếu có cập nhật
        if(update.email){
            const dupeEmail = await userModel.findOne({_id: {$ne: userId}, email: update.email});
            if(dupeEmail){
                return res.status(400).json({error: 'Email đã tồn tại'});
            }
        }

        const updated = await userModel.findByIdAndUpdate(userId, update, {new: true});
        if(!updated) {
            return res.status(404).json({error: 'Không tìm thấy người dùng'});
        }
        return res.status(200).json({user: updated});
    } catch(error) {
        console.log(error);
        return res.status(400).json({error: error.message});
    }
}

// Đổi mật khẩu người dùng hiện tại
exports.ChangePassword = async(req, res, next) => {
    try {
        const userId = req.user && req.user._id;
        if(!userId) {
            return res.status(401).json({error: 'Chưa đăng nhập'});
        }
        const {oldPassword, newPassword} = req.body;
        if(!oldPassword || !newPassword){
            return res.status(400).json({error: 'Thiếu currentPassword hoặc newPassword'});
        }
        const user = await userModel.findById(userId);
        if(!user){
            return res.status(404).json({error: 'Không tìm thấy người dùng'});
        }
        const ok = await require('bcrypt').compare(oldPassword, user.password);
        if(!ok){
            return res.status(400).json({error: 'Mật khẩu hiện tại không đúng'});
        }
        const salt = await require('bcrypt').genSalt(10);
        user.password = await require('bcrypt').hash(newPassword, salt);
        await user.save();
        return res.status(200).json({msg: 'Đổi mật khẩu thành công'});
    } catch(error){
        console.log(error);
        return res.status(400).json({error: error.message});
    }
}

// Hoàn thiện hồ sơ: fullName, dateOfBirth, phoneNumber, avatarUrl or avatar file
exports.CompleteProfile = async(req, res, next) => {
    try {
        const userId = req.user && req.user._id;
        if(!userId) {
            return res.status(401).json({error: 'Chưa đăng nhập'});
        }
        
        console.log('CompleteProfile request:', {
            userId,
            body: req.body,
            file: req.file
        });
        
        const {fullName, dateOfBirth, phoneNumber, avatarUrl} = req.body;
        const update = {};
        if(typeof(fullName) !== 'undefined') update.fullName = fullName;
        if(typeof(dateOfBirth) !== 'undefined') update.dateOfBirth = dateOfBirth;
        if(typeof(phoneNumber) !== 'undefined') update.phoneNumber = phoneNumber;
        
        // Xử lý upload file avatar
        if(req.file){
            // Nếu có file upload, sử dụng file đã upload
            update.avatarUrl = '/uploads/' + req.file.filename;
            console.log('Avatar uploaded:', update.avatarUrl);
        } else if(avatarUrl && avatarUrl.trim()) {
            // Nếu không có file upload nhưng có avatarUrl từ body
            // Kiểm tra xem file có tồn tại không
            const fs = require('fs');
            const path = require('path');
            const filePath = path.join(__dirname, '..', 'public', avatarUrl);
            
            if(fs.existsSync(filePath)) {
                update.avatarUrl = avatarUrl;
                console.log('Using existing avatar:', avatarUrl);
            } else {
                console.log('Avatar file does not exist:', avatarUrl);
                // Không cập nhật avatarUrl nếu file không tồn tại
            }
        }

        const updated = await userModel.findByIdAndUpdate(userId, update, {new: true});
        if(!updated) {
            return res.status(404).json({error: 'Không tìm thấy người dùng'});
        }
        
        console.log('Profile updated successfully:', updated);
        return res.status(200).json({user: updated});
    } catch(error){
        console.log('CompleteProfile error:', error);
        return res.status(400).json({error: error.message});
    }
}

// Admin: cập nhật quyền (roles) cho người dùng
exports.UpdateRoles = async(req, res, next) => {
    try {
        const targetUserId = req.params.id;
        let {roles} = req.body; // có thể là mảng hoặc chuỗi đơn
        if(!roles || (Array.isArray(roles) && roles.length === 0)){
            return res.status(400).json({error: 'Thiếu roles'});
        }
        if(!Array.isArray(roles)){
            roles = [roles];
        }
        const allowed = ['user','admin'];
        const invalid = roles.filter(r => !allowed.includes(r));
        if(invalid.length){
            return res.status(400).json({error: 'Role không hợp lệ', invalid});
        }
        const updated = await userModel.findByIdAndUpdate(targetUserId, {roles}, {new: true});
        if(!updated){
            return res.status(404).json({error: 'Không tìm thấy người dùng'});
        }
        return res.status(200).json({user: updated});
    } catch(error){
        console.log(error);
        return res.status(400).json({error: error.message});
    }
}