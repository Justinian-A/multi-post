import { Content, AdaptedContent, MediaItem, PlatformAdapter, PlatformConstraints } from './types'

/**
 * 微信公众号内容适配器
 */
export class WechatAdapter implements PlatformAdapter {
  platformId = 'wechat'
  platformName = '微信公众号'

  constraints: PlatformConstraints = {
    maxTitleLength: 64,
    maxBodyLength: 20000,
    maxImages: 20,
    maxVideos: 1,
    maxImageSize: 10 * 1024 * 1024, // 10MB
    maxVideoSize: 500 * 1024 * 1024, // 500MB
    maxVideoDuration: 600, // 10分钟
    supportedImageFormats: ['jpg', 'jpeg', 'png', 'gif'],
    supportedVideoFormats: ['mp4']
  }

  async adapt(content: Content): Promise<AdaptedContent> {
    const warnings: string[] = []

    // 适配标题
    const { title, truncated } = this.adaptTitle(content.title)
    if (truncated) {
      warnings.push(`标题已截断至${this.constraints.maxTitleLength}字`)
    }

    // 适配正文 - 微信公众号需要特殊处理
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
        author: '',
        digest: this.generateDigest(content.body),
        commentEnabled: true,
        originalDeclared: false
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
    // 微信公众号使用自己的富文本格式
    // 需要将标准HTML转换为微信支持的格式
    let adapted = body

    // 移除不支持的标签
    adapted = adapted.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    adapted = adapted.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')

    // 转换链接为文字（微信不支持外部链接）
    adapted = adapted.replace(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, '$2')

    // 确保图片标签正确闭合
    adapted = adapted.replace(/<img([^>]*)>/gi, '<img$1 />')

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
    // 微信公众号不支持标签系统，但可以在文末添加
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

    return { valid: errors.length === 0, errors }
  }

  private generateDigest(body: string): string {
    // 生成摘要，取前120字
    const text = body.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
    return text.length > 120 ? text.substring(0, 120) + '...' : text
  }

  private getImageFormat(url: string): string {
    const match = url.match(/\.(\w+)(\?.*)?$/)
    return match ? match[1].toLowerCase() : ''
  }
}
