/**
 * 内容适配引擎
 * 负责将通用内容格式转换为各平台特定格式
 */

export interface Content {
  title: string
  body: string
  images: MediaItem[]
  videos: MediaItem[]
  tags: string[]
  cover?: MediaItem
}

export interface MediaItem {
  id: string
  url: string
  path?: string
  type: 'image' | 'video'
  width?: number
  height?: number
  size?: number
}

export interface AdaptedContent {
  platform: string
  title: string
  body: string
  images: MediaItem[]
  videos: MediaItem[]
  tags: string[]
  cover?: MediaItem
  metadata?: Record<string, any>
  warnings: string[]
}

export interface PlatformConstraints {
  maxTitleLength: number
  maxBodyLength: number
  maxImages: number
  maxVideos: number
  maxImageSize: number // bytes
  maxVideoSize: number // bytes
  maxVideoDuration: number // seconds
  imageAspectRatio?: string // e.g., '3:4', '1:1'
  supportedImageFormats: string[]
  supportedVideoFormats: string[]
  tagPrefix?: string // e.g., '#'
  tagMaxLength?: number
}

/**
 * 平台适配器接口
 */
export interface PlatformAdapter {
  platformId: string
  platformName: string
  constraints: PlatformConstraints

  /**
   * 适配内容
   */
  adapt(content: Content): Promise<AdaptedContent>

  /**
   * 适配标题
   */
  adaptTitle(title: string): { title: string; truncated: boolean }

  /**
   * 适配正文
   */
  adaptBody(body: string): string

  /**
   * 适配图片
   */
  adaptImages(images: MediaItem[]): Promise<{ images: MediaItem[]; warnings: string[] }>

  /**
   * 适配标签
   */
  adaptTags(tags: string[]): string[]

  /**
   * 验证内容
   */
  validate(content: Content): { valid: boolean; errors: string[] }
}
