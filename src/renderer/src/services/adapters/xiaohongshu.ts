import { Content, AdaptedContent, MediaItem, PlatformAdapter, PlatformConstraints } from './types'

/**
 * 小红书内容适配器
 */
export class XiaohongshuAdapter implements PlatformAdapter {
  platformId = 'xiaohongshu'
  platformName = '小红书'

  constraints: PlatformConstraints = {
    maxTitleLength: 20,
    maxBodyLength: 1000,
    maxImages: 9,
    maxVideos: 1,
    maxImageSize: 10 * 1024 * 1024, // 10MB
    maxVideoSize: 100 * 1024 * 1024, // 100MB
    maxVideoDuration: 300, // 5分钟
    imageAspectRatio: '3:4', // 竖版
    supportedImageFormats: ['jpg', 'jpeg', 'png'],
    supportedVideoFormats: ['mp4'],
    tagPrefix: '#',
    tagMaxLength: 20
  }

  async adapt(content: Content): Promise<AdaptedContent> {
    const warnings: string[] = []

    // 适配标题
    const { title, truncated } = this.adaptTitle(content.title)
    if (truncated) {
      warnings.push(`标题已截断至${this.constraints.maxTitleLength}字`)
    }

    // 适配正文
    const body = this.adaptBody(content.body)

    // 适配图片
    const { images, warnings: imageWarnings } = await this.adaptImages(content.images)
    warnings.push(...imageWarnings)

    // 适配标签
    const tags = this.adaptTags(content.tags)

    return {
      platform: this.platformId,
      title,
      body,
      images,
      videos: content.videos.slice(0, this.constraints.maxVideos),
      tags,
      cover: images[0], // 小红书第一张图作为封面
      metadata: {
        location: '',
        topic: '',
        atUsers: []
      },
      warnings
    }
  }

  adaptTitle(title: string): { title: string; truncated: boolean } {
    if (title.length <= this.constraints.maxTitleLength) {
      return { title, truncated: false }
    }
    return {
      title: title.substring(0, this.constraints.maxTitleLength) + '...',
      truncated: true
    }
  }

  adaptBody(body: string): string {
    // 小红书使用纯文本格式，段落之间空行
    let adapted = body

    // 移除所有HTML标签
    adapted = adapted.replace(/<br\s*\/?>/gi, '\n')
    adapted = adapted.replace(/<\/p>/gi, '\n\n')
    adapted = adapted.replace(/<\/div>/gi, '\n')
    adapted = adapted.replace(/<[^>]+>/g, '')

    // 清理多余空行
    adapted = adapted.replace(/\n{3,}/g, '\n\n')

    // 适当添加emoji（可选）
    // adapted = this.addEmojis(adapted)

    return adapted.trim()
  }

  async adaptImages(images: MediaItem[]): Promise<{ images: MediaItem[]; warnings: string[] }> {
    const warnings: string[] = []
    const adaptedImages: MediaItem[] = []

    for (const image of images.slice(0, this.constraints.maxImages)) {
      // 检查图片格式
      const format = this.getImageFormat(image.url)
      if (!this.constraints.supportedImageFormats.includes(format)) {
        warnings.push(`图片 ${image.id} 格式不支持: ${format}`)
        continue
      }

      // 检查图片大小
      if (image.size && image.size > this.constraints.maxImageSize) {
        warnings.push(`图片 ${image.id} 超过大小限制: ${(image.size / 1024 / 1024).toFixed(2)}MB`)
      }

      // 检查图片比例（小红书推荐3:4竖版）
      if (image.width && image.height) {
        const ratio = image.width / image.height
        const targetRatio = 3 / 4
        if (Math.abs(ratio - targetRatio) > 0.2) {
          warnings.push(`图片 ${image.id} 不是3:4比例，建议裁剪`)
        }
      }

      adaptedImages.push(image)
    }

    if (images.length > this.constraints.maxImages) {
      warnings.push(`图片数量超过限制，已保留前${this.constraints.maxImages}张`)
    }

    return { images: adaptedImages, warnings }
  }

  adaptTags(tags: string[]): string[] {
    // 小红书标签格式：#标签名
    return tags
      .map(tag => {
        const cleaned = tag.replace(/^#/, '').trim()
        if (cleaned.length > (this.constraints.tagMaxLength || 20)) {
          return '#' + cleaned.substring(0, this.constraints.tagMaxLength!)
        }
        return '#' + cleaned
      })
      .filter(tag => tag.length > 1)
  }

  validate(content: Content): { valid: boolean; errors: string[] } {
    const errors: string[] = []

    if (!content.title.trim()) {
      errors.push('标题不能为空')
    }

    if (content.title.length > this.constraints.maxTitleLength) {
      errors.push(`标题超过${this.constraints.maxTitleLength}字限制`)
    }

    if (!content.body.trim()) {
      errors.push('内容不能为空')
    }

    if (content.body.length > this.constraints.maxBodyLength) {
      errors.push(`内容超过${this.constraints.maxBodyLength}字限制`)
    }

    if (content.images.length === 0) {
      errors.push('小红书至少需要1张图片')
    }

    if (content.images.length > this.constraints.maxImages) {
      errors.push(`图片数量超过限制: ${this.constraints.maxImages}`)
    }

    return { valid: errors.length === 0, errors }
  }

  private getImageFormat(url: string): string {
    const match = url.match(/\.(\w+)(\?.*)?$/)
    return match ? match[1].toLowerCase() : ''
  }
}
