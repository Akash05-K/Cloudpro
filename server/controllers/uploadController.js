const cloudinary = require('cloudinary').v2;
const multer = require('multer');
const streamifier = require('streamifier');

/**
 * Cloudinary Configuration
 * Uses free tier (25 monthly credits)
 * Supports image and document uploads for task attachments
 */
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Use memory storage so we can upload to Cloudinary manually
// (multer-storage-cloudinary has a bug with non-image file URLs)
const storage = multer.memoryStorage();

// Multer upload middleware (5MB limit)
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
});

/**
 * Upload a buffer to Cloudinary using upload_stream
 * Returns the Cloudinary response with the correct URL for all file types
 */
const uploadToCloudinary = (fileBuffer, options) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) return reject(error);
      resolve(result);
    });
    streamifier.createReadStream(fileBuffer).pipe(stream);
  });
};

/**
 * @desc    Upload a file to Cloudinary
 * @route   POST /api/upload
 * @access  Private
 */
const uploadFile = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded.',
      });
    }

    const isImage = req.file.mimetype.startsWith('image/');

    // Upload to Cloudinary with correct resource_type
    const result = await uploadToCloudinary(req.file.buffer, {
      folder: 'cloudpro-attachments',
      resource_type: isImage ? 'image' : 'raw',
      ...(isImage && { transformation: [{ width: 1200, crop: 'limit' }] }),
    });

    res.status(200).json({
      success: true,
      message: 'File uploaded successfully',
      data: {
        url: result.secure_url,
        publicId: result.public_id,
        originalName: req.file.originalname,
        size: req.file.size,
        resourceType: result.resource_type,
      },
    });
  } catch (error) {
    console.error('❌ Upload Error:', error.message);
    next(error);
  }
};

/**
 * @desc    Download a file (proxy through server to force download)
 * @route   GET /api/upload/download
 * @access  Private
 */
const downloadFile = async (req, res, next) => {
  try {
    const { url, filename } = req.query;

    if (!url) {
      return res.status(400).json({
        success: false,
        message: 'File URL is required.',
      });
    }

    // Fetch the file from Cloudinary
    const response = await fetch(url);

    if (!response.ok) {
      return res.status(404).json({
        success: false,
        message: 'File not found on cloud storage.',
      });
    }

    // Set download headers
    const downloadName = filename || 'attachment';
    res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
    res.setHeader('Content-Type', response.headers.get('content-type') || 'application/octet-stream');

    // Pipe the file to the response
    const arrayBuffer = await response.arrayBuffer();
    res.send(Buffer.from(arrayBuffer));
  } catch (error) {
    console.error('❌ Download Error:', error.message);
    next(error);
  }
};

/**
 * @desc    Delete a file from Cloudinary
 * @route   DELETE /api/upload/:publicId
 * @access  Private
 */
const deleteFile = async (req, res, next) => {
  try {
    const { publicId } = req.params;
    
    if (!publicId) {
      return res.status(400).json({
        success: false,
        message: 'Public ID is required.',
      });
    }

    // Try deleting as both image and raw (since we don't know the type)
    try {
      await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
    } catch (e) {
      await cloudinary.uploader.destroy(publicId, { resource_type: 'raw' });
    }

    res.json({
      success: true,
      message: 'File deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  upload,
  uploadFile,
  downloadFile,
  deleteFile,
};
