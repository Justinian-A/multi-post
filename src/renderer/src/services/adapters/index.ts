import { Content, AdaptedContent, PlatformAdapter } from './types'
import { ZhihuAdapter } from './zhihu'
import { WechatAdapter } from './wechat'
import { BilibiliAdapter } from './bilibili'
import { XiaohongshuAdapter } from './xiaohongshu'

/**
 * 内容适配引擎
 * 管理所有平台适配器，提供统一的适配接口
 */
export class AdapterEngine {
  private adapters: Map<string, PlatformAdapter> = new Map()

  constructor() {
    this.registerDefaultAdapters()
  }

  /**
   * 注册默认适配器
   */
  private registerDefaultAdapters(): void {
    this.registerAdapter(new ZhihuAdapter())
    this.registerAdapter(new WechatAdapter())
    this.registerAdapter(new BilibiliAdapter())
    this.registerAdapter(new XiaohongshuAdapter())
  }

  /**
   * 注册适配器
   */
  registerAdapter(adapter: PlatformAdapter): void {
    this.adapters.set(adapter.platformId, adapter)
    console.log(`Registered adapter: ${adapter.platformName}`)
  }

  /**
   * 获取适配器
   */
  getAdapter(platformId: string): PlatformAdapter | undefined {
    return this.adapters.get(platformId)
  }

  /**
   * 获取所有平台约束
   */
  getAllConstraints() {
    return Array.from(this.adapters.entries()).map(([id, adapter]) => ({
      platformId: id,
      platformName: adapter.platformName,
      constraints: adapter.constraints
    }))
  }

  /**
   * 适配内容到指定平台
   */
  async adaptForPlatform(platformId: string, content: Content): Promise<AdaptedContent | null> {
    const adapter = this.adapters.get(platformId)
    if (!adapter) {
      console.error(`Adapter not found: ${platformId}`)
      return null
    }

    return adapter.adapt(content)
  }

  /**
   * 适配内容到多个平台
   */
  async adaptForMultiple(platformIds: string[], content: Content): Promise<Map<string, AdaptedContent>> {
    const results = new Map<string, AdaptedContent>()

    const adaptPromises = platformIds.map(async (platformId) => {
      const adapted = await this.adaptForPlatform(platformId, content)
      if (adapted) {
        results.set(platformId, adapted)
      }
    })

    await Promise.all(adaptPromises)
    return results
  }

  /**
   * 验证内容是否符合所有选定平台的要求
   */
  validateForPlatforms(platformIds: string[], content: Content): Map<string, { valid: boolean; errors: string[] }> {
    const results = new Map<string, { valid: boolean; errors: string[] }>()

    for (const platformId of platformIds) {
      const adapter = this.adapters.get(platformId)
      if (adapter) {
        results.set(platformId, adapter.validate(content))
      }
    }

    return results
  }

  /**
   * 获取所有平台的警告信息
   */
  async getAllWarnings(platformIds: string[], content: Content): Promise<Map<string, string[]>> {
    const warnings = new Map<string, string[]>()

    for (const platformId of platformIds) {
      const adapted = await this.adaptForPlatform(platformId, content)
      if (adapted) {
        warnings.set(platformId, adapted.warnings)
      }
    }

    return warnings
  }
}

// 导出单例
export const adapterEngine = new AdapterEngine()

// 导出类型
export type { Content, AdaptedContent, PlatformAdapter } from './types'
