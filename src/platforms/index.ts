import { PlatformDriver, Content, PublishResult, PreviewResult } from './types'
import { ZhihuDriver } from './zhihu'
import { WechatDriver } from './wechat'
import { BilibiliDriver } from './bilibili'
import { XiaohongshuDriver } from './xiaohongshu'

/**
 * 平台驱动管理器
 * 负责管理所有平台驱动的生命周期
 */
export class PlatformManager {
  private drivers: Map<string, PlatformDriver> = new Map()
  private initialized = false

  constructor() {
    this.registerDefaultDrivers()
  }

  /**
   * 注册默认平台驱动
   */
  private registerDefaultDrivers(): void {
    this.registerDriver(new ZhihuDriver())
    this.registerDriver(new WechatDriver())
    this.registerDriver(new BilibiliDriver())
    this.registerDriver(new XiaohongshuDriver())
  }

  /**
   * 注册平台驱动
   */
  registerDriver(driver: PlatformDriver): void {
    this.drivers.set(driver.config.id, driver)
    console.log(`Registered platform driver: ${driver.config.name}`)
  }

  /**
   * 获取平台驱动
   */
  getDriver(platformId: string): PlatformDriver | undefined {
    return this.drivers.get(platformId)
  }

  /**
   * 获取所有平台配置
   */
  getAllPlatformConfigs() {
    return Array.from(this.drivers.values()).map(driver => driver.config)
  }

  /**
   * 初始化所有驱动
   */
  async initializeAll(): Promise<void> {
    if (this.initialized) return

    const initPromises = Array.from(this.drivers.values()).map(driver =>
      driver.initialize().catch(err => {
        console.error(`Failed to initialize ${driver.config.name}:`, err)
      })
    )

    await Promise.all(initPromises)
    this.initialized = true
  }

  /**
   * 发布到指定平台
   */
  async publishToPlatform(platformId: string, content: Content): Promise<PublishResult> {
    const driver = this.drivers.get(platformId)
    if (!driver) {
      return {
        success: false,
        platform: platformId,
        error: `Platform driver not found: ${platformId}`
      }
    }

    try {
      const adaptedContent = await driver.adaptContent(content)
      return await driver.publish(adaptedContent)
    } catch (error: any) {
      return {
        success: false,
        platform: platformId,
        error: error.message
      }
    }
  }

  /**
   * 发布到多个平台
   */
  async publishToMultiple(platformIds: string[], content: Content): Promise<PublishResult[]> {
    const publishPromises = platformIds.map(id => this.publishToPlatform(id, content))
    return Promise.all(publishPromises)
  }

  /**
   * 预览内容在指定平台的效果
   */
  async previewOnPlatform(platformId: string, content: Content): Promise<PreviewResult | null> {
    const driver = this.drivers.get(platformId)
    if (!driver) return null

    const adaptedContent = await driver.adaptContent(content)
    return driver.preview(adaptedContent)
  }

  /**
   * 清理所有驱动资源
   */
  async cleanupAll(): Promise<void> {
    const cleanupPromises = Array.from(this.drivers.values()).map(driver =>
      driver.cleanup().catch(err => {
        console.error(`Failed to cleanup ${driver.config.name}:`, err)
      })
    )

    await Promise.all(cleanupPromises)
  }
}

// 导出单例
export const platformManager = new PlatformManager()
