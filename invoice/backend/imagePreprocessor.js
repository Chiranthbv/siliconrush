const sharp = require('sharp');

/**
 * Image Preprocessing Module
 * Enhances images for better OCR and AI Vision results
 */

class ImagePreprocessor {
  /**
   * Apply comprehensive enhancement to image
   * @param {Buffer} imageBuffer - Input image buffer
   * @param {Object} options - Enhancement options
   * @returns {Promise<Buffer>} Enhanced image buffer
   */
  static async enhance(imageBuffer, options = {}) {
    const {
      brightness = parseFloat(process.env.IMAGE_BRIGHTNESS || 1.1),
      contrast = parseFloat(process.env.IMAGE_CONTRAST || 1.2),
      sharpen = true,
      denoise = true,
      normalize = true,
      quality = parseFloat(process.env.IMAGE_COMPRESSION_QUALITY || 0.92)
    } = options;

    try {
      console.log('🖼️  Starting image preprocessing...');

      let pipeline = sharp(imageBuffer);

      // 1. Convert to grayscale for better OCR
      console.log('  ✓ Converting to grayscale');
      pipeline = pipeline.greyscale();

      // 2. Normalize to enhance contrast
      if (normalize) {
        console.log('  ✓ Normalizing contrast');
        pipeline = pipeline.normalize();
      }

      // 3. Sharpen edges for text clarity
      if (sharpen) {
        console.log('  ✓ Sharpening edges');
        pipeline = pipeline.sharpen({
          sigma: 2 // Adjust for more aggressive sharpening
        });
      }

      // 4. Modulate brightness and saturation
      console.log(`  ✓ Adjusting brightness (${brightness}) and contrast (${contrast})`);
      pipeline = pipeline.modulate({
        brightness: brightness,
        saturation: 0, // Remove any remaining color
        contrast: contrast
      });

      // 5. Apply morphological operations for text enhancement (if denoise)
      if (denoise) {
        console.log('  ✓ Applying denoise');
        // Erode then dilate to remove noise while preserving text
        pipeline = pipeline.morphology('erode', {
          size: 1,
          iterations: 1
        });
        pipeline = pipeline.morphology('dilate', {
          size: 1,
          iterations: 1
        });
      }

      // 6. Final enhancement: increase saturation to make text darker
      console.log('  ✓ Final text enhancement');
      pipeline = pipeline.modulate({
        brightness: 1.0,
        saturation: 0
      });

      // 7. Convert to PNG and compress
      console.log('  ✓ Converting to PNG with compression');
      const enhancedBuffer = await pipeline
        .png({ compressionLevel: 9 })
        .toBuffer();

      console.log(`✅ Image preprocessing complete. Size: ${(enhancedBuffer.length / 1024).toFixed(2)} KB`);
      return enhancedBuffer;
    } catch (error) {
      console.error('❌ Error during image preprocessing:', error);
      // Return original buffer if enhancement fails
      console.log('  ⚠️  Using original image');
      return imageBuffer;
    }
  }

  /**
   * Rotate image to correct orientation
   * @param {Buffer} imageBuffer - Input image buffer
   * @param {number} degrees - Rotation degrees (0, 90, 180, 270)
   * @returns {Promise<Buffer>} Rotated image buffer
   */
  static async rotate(imageBuffer, degrees = 0) {
    try {
      if (degrees === 0 || degrees === 360) {
        return imageBuffer;
      }

      console.log(`  ✓ Rotating image by ${degrees} degrees`);
      return await sharp(imageBuffer)
        .rotate(degrees)
        .png()
        .toBuffer();
    } catch (error) {
      console.error('Error rotating image:', error);
      return imageBuffer;
    }
  }

  /**
   * Deskew image (remove rotation)
   * Uses threshold-based approach
   * @param {Buffer} imageBuffer - Input image buffer
   * @returns {Promise<Buffer>} Deskewed image buffer
   */
  static async deskew(imageBuffer) {
    try {
      console.log('  ✓ Analyzing image skew');
      // Note: True deskewing would require Tesseract.js PSM analysis
      // For now, this is a placeholder for future enhancement
      return imageBuffer;
    } catch (error) {
      console.error('Error deskewing image:', error);
      return imageBuffer;
    }
  }

  /**
   * Resize image for optimal processing
   * @param {Buffer} imageBuffer - Input image buffer
   * @param {Object} options - Resize options
   * @returns {Promise<Buffer>} Resized image buffer
   */
  static async resize(imageBuffer, options = {}) {
    const {
      maxWidth = 2400,
      maxHeight = 3200,
      fit = 'inside'
    } = options;

    try {
      const metadata = await sharp(imageBuffer).metadata();

      if (metadata.width > maxWidth || metadata.height > maxHeight) {
        console.log(`  ✓ Resizing image from ${metadata.width}x${metadata.height}`);
        return await sharp(imageBuffer)
          .resize(maxWidth, maxHeight, {
            fit: fit,
            withoutEnlargement: true,
            background: { r: 255, g: 255, b: 255, alpha: 1 }
          })
          .png()
          .toBuffer();
      }

      return imageBuffer;
    } catch (error) {
      console.error('Error resizing image:', error);
      return imageBuffer;
    }
  }

  /**
   * Convert image to binary (black and white only)
   * Useful for high-contrast documents
   * @param {Buffer} imageBuffer - Input image buffer
   * @param {number} threshold - Binary threshold (0-255, default 128)
   * @returns {Promise<Buffer>} Binary image buffer
   */
  static async toBinary(imageBuffer, threshold = 128) {
    try {
      console.log(`  ✓ Converting to binary (threshold: ${threshold})`);

      // Get image metadata and convert to raw pixel data
      const image = sharp(imageBuffer).greyscale();
      const { data, info } = await image
        .raw()
        .toBuffer({ resolveWithObject: true });

      // Apply binary threshold
      for (let i = 0; i < data.length; i++) {
        data[i] = data[i] > threshold ? 255 : 0;
      }

      // Convert back to PNG
      return await sharp(Buffer.from(data), {
        raw: {
          width: info.width,
          height: info.height,
          channels: 1
        }
      })
        .png()
        .toBuffer();
    } catch (error) {
      console.error('Error converting to binary:', error);
      return imageBuffer;
    }
  }

  /**
   * Apply multiple preprocessing steps in sequence
   * @param {Buffer} imageBuffer - Input image buffer
   * @param {Array<string>} steps - Array of preprocessing steps
   * @returns {Promise<Buffer>} Processed image buffer
   */
  static async applySteps(imageBuffer, steps = ['resize', 'enhance']) {
    try {
      let buffer = imageBuffer;

      for (const step of steps) {
        switch (step) {
          case 'resize':
            buffer = await this.resize(buffer);
            break;
          case 'enhance':
            buffer = await this.enhance(buffer);
            break;
          case 'binary':
            buffer = await this.toBinary(buffer);
            break;
          case 'deskew':
            buffer = await this.deskew(buffer);
            break;
          default:
            console.warn(`Unknown preprocessing step: ${step}`);
        }
      }

      return buffer;
    } catch (error) {
      console.error('Error applying preprocessing steps:', error);
      return imageBuffer;
    }
  }
}

module.exports = ImagePreprocessor;
