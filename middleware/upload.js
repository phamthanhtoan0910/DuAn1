const path = require('path');
const fs = require('fs');
const multer = require('multer');

const uploadsDir = path.join(__dirname, '..', 'public', 'uploads');
console.log('Uploads directory:', uploadsDir);
console.log('Directory exists:', fs.existsSync(uploadsDir));

if (!fs.existsSync(uploadsDir)) {
    console.log('Creating uploads directory...');
    fs.mkdirSync(uploadsDir, { recursive: true });
    console.log('Directory created successfully');
}

function sanitizeBaseName(name) {
    // Chuẩn hoá, bỏ dấu tiếng Việt và ký tự đặc biệt, thay khoảng trắng bằng '-'
    const withoutDiacritics = name
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
    const replacedSpaces = withoutDiacritics.replace(/\s+/g, '-');
    const cleaned = replacedSpaces.replace(/[^a-zA-Z0-9_-]/g, '');
    return cleaned || 'file';
}

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        console.log('Upload destination:', uploadsDir);
        console.log('Directory exists:', require('fs').existsSync(uploadsDir));
        
        // Đảm bảo thư mục tồn tại
        if (!require('fs').existsSync(uploadsDir)) {
            require('fs').mkdirSync(uploadsDir, { recursive: true });
            console.log('Created uploads directory');
        }
        
        cb(null, uploadsDir);
    },
    filename: function (req, file, cb) {
        const ext = path.extname(file.originalname);
        const rawBase = path.basename(file.originalname, ext);
        const base = sanitizeBaseName(rawBase);
        const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const filename = base + '-' + unique + ext.toLowerCase();
        console.log('Generated filename:', filename);
        console.log('Full path will be:', path.join(uploadsDir, filename));
        cb(null, filename);
    }
});

const fileFilter = function (req, file, cb) {
    console.log('File filter - Original name:', file.originalname);
    console.log('File filter - MIME type:', file.mimetype);
    console.log('File filter - Field name:', file.fieldname);
    
    const allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
        console.log('File accepted');
        return cb(null, true);
    }
    console.log('File rejected - invalid MIME type');
    cb(new Error('File không hợp lệ. Chỉ chấp nhận ảnh jpeg/png/gif/webp'));
}

const upload = multer({ 
    storage, 
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB limit
    },
    onError: function (err, next) {
        console.log('Multer error:', err);
        next(err);
    }
});

// Middleware để log sau khi upload
const logUpload = (req, res, next) => {
    if (req.file) {
        console.log('File uploaded successfully:', req.file);
        console.log('File path:', path.join(uploadsDir, req.file.filename));
        console.log('File exists:', require('fs').existsSync(path.join(uploadsDir, req.file.filename)));
    } else {
        console.log('No file uploaded');
    }
    next();
};

// Error handling middleware
const handleUploadError = (err, req, res, next) => {
    console.log('Upload error:', err);
    if (err instanceof multer.MulterError) {
        console.log('Multer error code:', err.code);
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: 'File quá lớn. Kích thước tối đa 5MB.' });
        }
        return res.status(400).json({ error: 'Lỗi upload file: ' + err.message });
    } else if (err) {
        console.log('General upload error:', err.message);
        return res.status(400).json({ error: err.message });
    }
    next();
};

module.exports = { upload, handleUploadError, logUpload };



