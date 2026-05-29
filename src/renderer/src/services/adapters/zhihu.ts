import { Content, AdaptedContent, MediaItem, PlatformAdapter, PlatformConstraints } from './types'

/**
 * 知乎内容适配器
 */
export class ZhihuAdapter implements PlatformAdapter {
  platformId = 'zhihu'
  platformName = '知乎'

  constraints: PlatformConstraints = {
    maxTitleLength: 100,
    maxBodyLength: 50000,
    maxImages: 20,
    maxVideos: 1,
    maxImageSize: 5 * 1024 * 1024, // 5MB
    maxVideoSize: 200 * 1024 * 1024, // 200MB
    maxVideoDuration: 600, // 10分钟
    supportedImageFormats: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
    supportedVideoFormats: ['mp4', 'mov']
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
      cover: content.cover || images[0],
      metadata: {
        columnId: '', // 需要用户选择专栏
        commentPermission: 'all'
      },
      warnings
    }
  }

  adaptTitle(title: string): { title: string; truncated: boolean } {
    if (title.length <= this.constraints.maxTitleLength) {
      return { title, truncated: false }
    }
    return {
      title: title.substring(0, this.constraints.maxTitleLength),
      truncated: true
    }
  }

  adaptBody(body: string): string {
    // 知乎支持富文本HTML，基本不需要特殊处理
    // 但需要确保图片标签正确
    return body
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
        // TODO: 自动压缩
      }

      adaptedImages.push(image)
    }

    if (images.length > this.constraints.maxImages) {
      warnings.push(`图片数量超过限制，已保留前${this.constraints.maxImages}张`)
    }

    return { images: adaptedImages, warnings }
  }

  adaptTags(tags: string[]): string[] {
    // 知乎标签不需要特殊前缀
    return tags.map(tag => tag.replace(/^#/, ''))
  }

  validate(content: Content): { valid: boolean; errors: string[] } {
    const errors: string[] = []

    if (!content.title.trim()) {
      errors.push('标题不能为空')
    }

    if (!content.body.trim()) {
      errors.push('内容不能为空')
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
