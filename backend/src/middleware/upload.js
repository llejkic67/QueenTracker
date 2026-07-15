const multer = require('multer');

// Sliku profila držimo u memoriji (kao Buffer) da bismo je sačuvali u bazu
// (kolona profile_image, tip MEDIUMBLOB). Alternativa bi bila čuvanje na disku.
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // maksimum 2 MB
  fileFilter: (req, file, cb) => {
    // Prihvatamo samo slike (image/png, image/jpeg, ...).
    if (file.mimetype.startsWith('image/')) return cb(null, true);
    cb(new Error('Dozvoljene su samo slike'));
  },
});

module.exports = upload;
