const express = require('express');
const router = express.Router();
const { upload, uploadFile, downloadFile, deleteFile } = require('../controllers/uploadController');
const auth = require('../middleware/auth');

/**
 * Upload Routes
 * Handles file upload/download/delete via Cloudinary.
 * 
 * POST   /api/upload          - Upload a file
 * GET    /api/upload/download  - Download a file (proxy)
 * DELETE /api/upload/:publicId - Delete a file from Cloudinary
 */

router.post('/', auth, upload.single('file'), uploadFile);
router.get('/download', auth, downloadFile);
router.delete('/:publicId', auth, deleteFile);

module.exports = router;
