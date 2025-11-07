const checkRole = (...allowedRoles) => {
    return (req, res, next) => {
        try {
            const user = req.user; //user sẽ được xác thực trong auth
            if(!user) {
                return res.status(401).json({error: 'Chưa các thực người dùng'});
            }
            //kiểm tra user có ít nhất 1 quyền trong trong danh sách được phép không 
            const hasRole = user.roles.some(roles => allowedRoles.includes(roles));

            if(!hasRole) {
                return res.status(403).json({error: 'Không có quyền'});
            }

            next();
        } catch(error) {
            res.status(500).json({error: 'Lỗi kiểm tra quyền'});
        }
    }
}

module.exports = {checkRole};