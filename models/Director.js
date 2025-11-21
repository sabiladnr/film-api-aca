const mongoose = require('mongoose');

const directorSchema = new mongoose.Schema({
    name: { 
        type: String, 
        required: [true, 'Nama sutradara harus diisi'],
        trim: true,
        maxlength: [100, 'Nama sutradara maksimal 100 karakter']
    },
    birthYear: { 
        type: Number, 
        required: [true, 'Tahun lahir harus diisi'],
        min: [1800, 'Tahun lahir minimal 1800'],
        max: [new Date().getFullYear(), 'Tahun lahir tidak boleh melebihi tahun sekarang']
    },
    nationality: {
        type: String,
        trim: true,
        default: 'Tidak diketahui'
    },
    bio: {
        type: String,
        trim: true,
        maxlength: [500, 'Bio maksimal 500 karakter']
    }
}, { 
    timestamps: true  // Otomatis menambahkan createdAt dan updatedAt
});

const Director = mongoose.model('Director', directorSchema);

module.exports = Director;