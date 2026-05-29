import { contextBridge, ipcRenderer } from 'electron'

export interface ElectronAPI {
  getPlatformInfo: () => Promise<{ platform: string; arch: string }>
  minimizeWindow: () => void
  maximizeWindow: () => void
  closeWindow: () => void
  // Playwright 相关
  playwright: {
    checkLogin: (platform: string) => Promise<boolean>
    openLogin: (platform: string) => Promise<{ success: boolean; error?: string }>
    waitForLogin: (platform: string, timeout?: number) => Promise<{ success: boolean; platform: string; username?: string; error?: string }>
    getSessionInfo: () => Promise<Array<{ platform: string; createdAt: Date; lastUsedAt: Date }>>
    closeSession: (platform: string) => Promise<{ success: boolean; error?: string }>
  }
  // 知乎相关
  zhihu: {
    publish: (content: { title: string; body: string; columnId?: string }) => Promise<{ success: boolean; postUrl?: string; error?: string }>
  }
  // 微信公众号相关
  wechat: {
    publish: (content: { title: string; body: string; digest?: string }) => Promise<{ success: boolean; postUrl?: string; error?: string }>
  }
  // B站相关
  bilibili: {
    publish: (content: { title: string; body: string; type?: 'dynamic' | 'article' }) => Promise<{ success: boolean; postUrl?: string; error?: string }>
  }
  // 小红书相关
  xiaohongshu: {
    publish: (content: { title: string; body: string; images?: string[] }) => Promise<{ success: boolean; postUrl?: string; error?: string }>
  }
  // 草稿相关
  draft: {
    save: (draft: { title: string; content: string; tags: string; platforms: string; coverUrl?: string }) => Promise<{ success: boolean; data?: any; error?: string }>
    update: (id: number, draft: Partial<{ title: string; content: string; tags: string; platforms: string; coverUrl?: string }>) => Promise<{ success: boolean; data?: any; error?: string }>
    get: (id: number) => Promise<{ success: boolean; data?: any; error?: string }>
    getAll: (limit?: number, offset?: number) => Promise<{ success: boolean; data?: any[]; error?: string }>
    delete: (id: number) => Promise<{ success: boolean; error?: string }>
    search: (keyword: string) => Promise<{ success: boolean; data?: any[]; error?: string }>
  }
  // 发布记录相关
  publish: {
    create: (record: { draftId?: number; title: string; platform: string; status: string; postUrl?: string; error?: string }) => Promise<{ success: boolean; data?: any; error?: string }>
    update: (id: number, record: Partial<{ status: string; postUrl?: string; error?: string }>) => Promise<{ success: boolean; data?: any; error?: string }>
    getAll: (limit?: number, offset?: number) => Promise<{ success: boolean; data?: any[]; error?: string }>
    getByPlatform: (platform: string, limit?: number) => Promise<{ success: boolean; data?: any[]; error?: string }>
    delete: (id: number) => Promise<{ success: boolean; error?: string }>
    stats: () => Promise<{ success: boolean; data?: { total: number; success: number; failed: number; byPlatform: Record<string, number> }; error?: string }>
  }
  // 定时任务相关
  scheduled: {
    create: (task: { draftId: number; title: string; platforms: string[]; scheduledAt: string }) => Promise<{ success: boolean; data?: any; error?: string }>
    getAll: (limit?: number, offset?: number) => Promise<{ success: boolean; data?: any[]; error?: string }>
    cancel: (taskId: number) => Promise<{ success: boolean; error?: string }>
    delete: (taskId: number) => Promise<{ success: boolean; error?: string }>
    getStatus: (taskId: number) => Promise<{ success: boolean; data?: any; error?: string }>
  }
  // 发布队列相关
  queue: {
    add: (task: { draftId: number; title: string; content: string; platforms: string[] }) => Promise<{ success: boolean; data?: any; error?: string }>
    cancel: (taskId: string) => Promise<{ success: boolean; error?: string }>
    status: () => Promise<{ success: boolean; data?: { pending: number; running: number; completed: number; failed: number }; error?: string }>
    allTasks: () => Promise<{ success: boolean; data?: any[]; error?: string }>
    currentTask: () => Promise<{ success: boolean; data?: any; error?: string }>
    clear: () => Promise<{ success: boolean; error?: string }>
  }
}

const electronAPI: ElectronAPI = {
  getPlatformInfo: () => ipcRenderer.invoke('get-platform-info'),
  minimizeWindow: () => ipcRenderer.send('window-minimize'),
  maximizeWindow: () => ipcRenderer.send('window-maximize'),
  closeWindow: () => ipcRenderer.send('window-close'),
  playwright: {
    checkLogin: (platform: string) => ipcRenderer.invoke('playwright:check-login', platform),
    openLogin: (platform: string) => ipcRenderer.invoke('playwright:open-login', platform),
    waitForLogin: (platform: string, timeout?: number) => ipcRenderer.invoke('playwright:wait-for-login', platform, timeout),
    getSessionInfo: () => ipcRenderer.invoke('playwright:get-session-info'),
    closeSession: (platform: string) => ipcRenderer.invoke('playwright:close-session', platform)
  },
  zhihu: {
    publish: (content) => ipcRenderer.invoke('zhihu:publish', content)
  },
  wechat: {
    publish: (content) => ipcRenderer.invoke('wechat:publish', content)
  },
  bilibili: {
    publish: (content) => ipcRenderer.invoke('bilibili:publish', content)
  },
  xiaohongshu: {
    publish: (content) => ipcRenderer.invoke('xiaohongshu:publish', content)
  },
  draft: {
    save: (draft) => ipcRenderer.invoke('draft:save', draft),
    update: (id, draft) => ipcRenderer.invoke('draft:update', id, draft),
    get: (id) => ipcRenderer.invoke('draft:get', id),
    getAll: (limit, offset) => ipcRenderer.invoke('draft:get-all', limit, offset),
    delete: (id) => ipcRenderer.invoke('draft:delete', id),
    search: (keyword) => ipcRenderer.invoke('draft:search', keyword)
  },
  publish: {
    create: (record) => ipcRenderer.invoke('publish:create', record),
    update: (id, record) => ipcRenderer.invoke('publish:update', id, record),
    getAll: (limit, offset) => ipcRenderer.invoke('publish:get-all', limit, offset),
    getByPlatform: (platform, limit) => ipcRenderer.invoke('publish:get-by-platform', platform, limit),
    delete: (id) => ipcRenderer.invoke('publish:delete', id),
    stats: () => ipcRenderer.invoke('publish:stats')
  },
  scheduled: {
    create: (task) => ipcRenderer.invoke('scheduled:create', task),
    getAll: (limit, offset) => ipcRenderer.invoke('scheduled:get-all', limit, offset),
    cancel: (taskId) => ipcRenderer.invoke('scheduled:cancel', taskId),
    delete: (taskId) => ipcRenderer.invoke('scheduled:delete', taskId),
    getStatus: (taskId) => ipcRenderer.invoke('scheduled:get-status', taskId)
  },
  queue: {
    add: (task) => ipcRenderer.invoke('queue:add', task),
    cancel: (taskId) => ipcRenderer.invoke('queue:cancel', taskId),
    status: () => ipcRenderer.invoke('queue:status'),
    allTasks: () => ipcRenderer.invoke('queue:all-tasks'),
    currentTask: () => ipcRenderer.invoke('queue:current-task'),
    clear: () => ipcRenderer.invoke('queue:clear')
  }
}

contextBridge.exposeInMainWorld('electronAPI', electronAPI)

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
