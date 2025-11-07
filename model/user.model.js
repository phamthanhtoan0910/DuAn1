const db = require('./db');
const jwt = require('jsonwebtoken');
require('dotenv').config();
const chuoi_ky_tu_bi_mat = process.env.TOKEN_SEC_KEY; 
const bcrypt = require('bcrypt');

const userSchema = new db.mongoose.Schema(
    {
        password: {type: String, required: true},
        email: {type: String, required: true},
        fullName: {type: String, required: false},
        dateOfBirth: {type: String, required: false},
        phoneNumber: {type: String, required: false},
        avatarUrl: {type: String, required: false},
        roles: {
            type: [String],
            enum: ['user', 'admin'],
            default: ['user'],
        },
        token: {
            type: String, required: false,
        }
    },
    {
        collection: 'Accounts'
    }
);

//Hàm tạo token
userSchema.statics.makeAuthToken = async (user) => {
    const token = jwt.sign({_id: user._id, email: user.email, roles: user.roles }, chuoi_ky_tu_bi_mat);
    user.token = token;
    await user.save();
    return token;
}

//Hàm tìm user theo email và password
userSchema.statics.findByEmailPassword = async(email, password) => {
    // Chỉ cho phép đăng nhập bằng email
    const user = await userModel.findOne({ email: email });
    if(!user) {
        throw new Error('Không tồn tại user với email này');
    }
    //kiểm tra password: bcrypt.compare(_chuỗi_pass_gửi_từ_client, _chuỗi_pass_mã_hóa_trong_CSDL);
    const checkPass = await bcrypt.compare(password, user.password);
    if(!checkPass) {
        throw new Error('Sai password');
    }
    return user;
}

let userModel = db.mongoose.model('userModel', userSchema);
module.exports = {userModel};