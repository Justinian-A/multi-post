/**
 * 平台驱动接口定义
 * 所有平台驱动都必须实现此接口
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

export interface PublishResult {
  success: boolean
  platform: string
  postId?: string
  postUrl?: string
  error?: string
  publishedAt?: Date
}

export interface PlatformConfig {
  id: string
  name: string
  icon: string
  enabled: boolean
  loginRequired: boolean
  maxImages?: number
  maxVideoDuration?: number
  supportedContentTypes: ('article' | 'note' | 'dynamic')[]
}

export interface LoginStatus {
  isLoggedIn: boolean
  username?: string
  avatar?: string
  lastLoginAt?: Date
}

/**
 * 平台驱动接口
 */
export interface PlatformDriver {
  /** 平台配置 */
  readonly config: PlatformConfig

  /** 初始化驱动 */
  initialize(): Promise<void>

  /** 获取登录状态 */
  getLoginStatus(): Promise<LoginStatus>

  /** 打开登录页面 */
  openLoginPage(): Promise<void>

  /** 适配内容格式 */
  adaptContent(content: Content): Promise<AdaptedContent>

  /** 发布内容 */
  publish(content: AdaptedContent): Promise<PublishResult>

  /** 模拟发布（预览） */
  preview(content: AdaptedContent): Promise<PreviewResult>

  /** 清理资源 */
  cleanup(): Promise<void>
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
}

export interface PreviewResult {
  platform: string
  previewHtml: string
  warnings: string[]
}
