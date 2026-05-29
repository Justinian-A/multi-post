import { Content, AdaptedContent, MediaItem, PlatformAdapter, PlatformConstraints } from './types'

/**
 * B站内容适配器
 */
export class BilibiliAdapter implements PlatformAdapter {
  platformId = 'bilibili'
  platformName = 'B站'

  constraints: PlatformConstraints = {
    maxTitleLength: 80,
    maxBodyLength: 10000,
    maxImages: 9,
    maxVideos: 1,
    maxImageSize: 5 * 1024 * 1024, // 5MB
    maxVideoSize: 500 * 1024 * 1024, // 500MB
    maxVideoDuration: 120, // 2分钟（动态）或更长（专栏）
    imageAspectRatio: '1:1', // 正方形
    supportedImageFormats: ['jpg', 'jpeg', 'png', 'gif'],
    supportedVideoFormats: ['mp4', 'flv']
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

    // 判断发布类型：动态或专栏
    const isDynamic = content.body.length < 500 && content.images.length <= 9

    return {
      platform: this.platformId,
      title,
      body,
      images,
      videos: content.videos.slice(0, this.constraints.maxVideos),
      tags,
      cover: content.cover || images[0],
      metadata: {
        type: isDynamic ? 'dynamic' : 'article',
        dynamicText: isDynamic ? content.body.replace(/<[^>]+>/g, '').substring(0, 233) : undefined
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
    // B站专栏支持基本的富文本
    let adapted = body

    // 移除不支持的标签
    adapted = adapted.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    adapted = adapted.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')

    return adapted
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

      // 检查图片比例（B站动态要求正方形）
      if (image.width && image.height) {
        const ratio = image.width / image.height
        if (Math.abs(ratio - 1) > 0.1) {
          warnings.push(`图片 ${image.id} 不是正方形，可能被裁剪`)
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
    // B站标签不需要特殊前缀
    return tags.map(tag => tag.replace(/^#/, ''))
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

    if (content.images.length > this.constraints.maxImages) {
      errors.push(`图片数量超过限制: ${this.constraints.maxImages}`)
    }

    if (content.videos.length > this.constraints.maxVideos) {
      errors.push(`视频数量超过限制: ${this.constraints.maxVideos}`)
    }

    return { valid: errors.length === 0, errors }
  }

  private getImageFormat(url: string): string {
    const match = url.match(/\.(\w+)(\?.*)?$/)
    return match ? match[1].toLowerCase() : ''
  }
}
