/**
 * 图片处理服务
 * 提供图片压缩、裁剪、尺寸适配等功能
 */

export interface ImageProcessOptions {
  maxWidth?: number
  maxHeight?: number
  quality?: number // 0-108
  format?: 'jpeg' | 'png' | 'webp'
  aspectRatio?: number // width/height
}

export interface ProcessedImage {
  url: string
  width: number
  height: number
  size: number
  format: string
}

/**
 * 图片处理服务
 */
export class ImageService {
  /**
   * 获取图片尺寸
   */
  async getImageDimensions(url: string): Promise<{ width: number; height: number }> {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => {
        resolve({ width: img.naturalWidth, height: img.naturalHeight })
      }
      img.onerror = () => {
        reject(new Error('Failed to load image'))
      }
      img.src = url
    })
  }

  /**
   * 压缩图片
   */
  async compressImage(url: string, options: ImageProcessOptions): Promise<ProcessedImage> {
    const { maxWidth = 1920, maxHeight = 1080, quality = 80, format = 'jpeg' } = options

    return new Promise((resolve, reject) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      
      img.onload = () => {
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')

        if (!ctx) {
          reject(new Error('Failed to get canvas context'))
          return
        }

        // 计算新尺寸
        let { width, height } = this.calculateSize(
          img.naturalWidth,
          img.naturalHeight,
          maxWidth,
          maxHeight,
          options.aspectRatio
        )

        canvas.width = width
        canvas.height = height

        // 绘制图片
        ctx.drawImage(img, 0, 0, width, height)

        // 转换为Blob
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Failed to compress image'))
              return
            }

            const processedUrl = URL.createObjectURL(blob)
            resolve({
              url: processedUrl,
              width,
              height,
              size: blob.size,
              format
            })
          },
          `image/${format}`,
          quality / 100
        )
      }

      img.onerror = () => {
        reject(new Error('Failed to load image'))
      }

      img.src = url
    })
  }

  /**
   * 裁剪图片
   */
  async cropImage(
    url: string,
    cropArea: { x: number; y: number; width: number; height: number },
    options: ImageProcessOptions
  ): Promise<ProcessedImage> {
    const { quality = 80, format = 'jpeg' } = options

    return new Promise((resolve, reject) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'

      img.onload = () => {
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')

        if (!ctx) {
          reject(new Error('Failed to get canvas context'))
          return
        }

        canvas.width = cropArea.width
        canvas.height = cropArea.height

        ctx.drawImage(
          img,
          cropArea.x,
          cropArea.y,
          cropArea.width,
          cropArea.height,
          0,
          0,
          cropArea.width,
          cropArea.height
        )

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Failed to crop image'))
              return
            }

            const processedUrl = URL.createObjectURL(blob)
            resolve({
              url: processedUrl,
              width: cropArea.width,
              height: cropArea.height,
              size: blob.size,
              format
            })
          },
          `image/${format}`,
          quality / 100
        )
      }

      img.onerror = () => {
        reject(new Error('Failed to load image'))
      }

      img.src = url
    })
  }

  /**
   * 适配图片到指定比例
   */
  async adaptToAspectRatio(
    url: string,
    targetRatio: number,
    options: ImageProcessOptions
  ): Promise<ProcessedImage> {
    const dimensions = await this.getImageDimensions(url)
    const currentRatio = dimensions.width / dimensions.height

    let cropArea: { x: number; y: number; width: number; height: number }

    if (currentRatio > targetRatio) {
      // 图片太宽，需要裁剪左右
      const newWidth = dimensions.height * targetRatio
      const x = (dimensions.width - newWidth) / 2
      cropArea = { x, y: 0, width: newWidth, height: dimensions.height }
    } else {
      // 图片太高，需要裁剪上下
      const newHeight = dimensions.width / targetRatio
      const y = (dimensions.height - newHeight) / 2
      cropArea = { x: 0, y, width: dimensions.width, height: newHeight }
    }

    return this.cropImage(url, cropArea, options)
  }

  /**
   * 计算缩放后的尺寸
   */
  private calculateSize(
    originalWidth: number,
    originalHeight: number,
    maxWidth: number,
    maxHeight: number,
    aspectRatio?: number
  ): { width: number; height: number } {
    let width = originalWidth
    let height = originalHeight

    // 如果有目标比例，先按比例调整
    if (aspectRatio) {
      const currentRatio = width / height
      if (currentRatio > aspectRatio) {
        width = height * aspectRatio
      } else {
        height = width / aspectRatio
      }
    }

    // 缩放到最大尺寸内
    if (width > maxWidth) {
      height = height * (maxWidth / width)
      width = maxWidth
    }

    if (height > maxHeight) {
      width = width * (maxHeight / height)
      height = maxHeight
    }

    return { width: Math.round(width), height: Math.round(height) }
  }

  /**
   * 获取图片文件大小
   */
  async getImageSize(url: string): Promise<number> {
    try {
      const response = await fetch(url)
      const blob = await response.blob()
      return blob.size
    } catch {
      return 0
    }
  }

  /**
   * 检查图片格式
   */
  getImageFormat(url: string): string {
    const match = url.match(/\.(\w+)(\?.*)?$/)
    return match ? match[1].toLowerCase() : ''
  }
}

// 导出单例
export const imageService = new ImageService()
