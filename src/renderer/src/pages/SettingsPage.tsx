import { useState, useEffect } from 'react'
import { Card, Typography, Form, Input, Switch, Button, Select, Divider, Space, message, Tabs } from 'antd'
import { SaveOutlined, ReloadOutlined } from '@ant-design/icons'

const { Title, Paragraph } = Typography

interface Settings {
  general: {
    language: string
    theme: string
    autoSave: boolean
    autoSaveInterval: number
  }
  publish: {
    defaultPlatforms: string[]
    simulateBeforePublish: boolean
    retryOnFailure: boolean
    maxRetries: number
  }
}

const defaultSettings: Settings = {
  general: {
    language: 'zh-CN',
    theme: 'light',
    autoSave: true,
    autoSaveInterval: 5
  },
  publish: {
    defaultPlatforms: ['zhihu'],
    simulateBeforePublish: true,
    retryOnFailure: true,
    maxRetries: 3
  }
}

const PLATFORMS = [
  { id: 'zhihu', name: '知乎', icon: '📘' },
  { id: 'wechat', name: '微信公众号', icon: '💬' },
  { id: 'bilibili', name: 'B站', icon: '📺' },
  { id: 'xiaohongshu', name: '小红书', icon: '📕' }
]

function SettingsPage() {
  const [settings, setSettings] = useState<Settings>(defaultSettings)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    // 从 localStorage 加载设置
    const savedSettings = localStorage.getItem('multipost-settings')
    if (savedSettings) {
      try {
        setSettings(JSON.parse(savedSettings))
      } catch (error) {
        console.error('Failed to load settings:', error)
      }
    }
  }, [])

  const handleSave = () => {
    setLoading(true)
    try {
      localStorage.setItem('multipost-settings', JSON.stringify(settings))
      message.success('设置已保存')
    } catch (error: any) {
      message.error('保存失败: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setSettings(defaultSettings)
    message.info('设置已重置为默认值')
  }

  const updateSettings = (section: keyof Settings, key: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: value
      }
    }))
  }

  const tabItems = [
    {
      key: 'general',
      label: '通用设置',
      children: (
        <Form layout="vertical">
          <Form.Item label="语言">
            <Select
              value={settings.general.language}
              onChange={(value) => updateSettings('general', 'language', value)}
            >
              <Select.Option value="zh-CN">简体中文</Select.Option>
              <Select.Option value="en-US">English</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item label="主题">
            <Select
              value={settings.general.theme}
              onChange={(value) => updateSettings('general', 'theme', value)}
            >
              <Select.Option value="light">浅色</Select.Option>
              <Select.Option value="dark">深色</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item label="自动保存">
            <Space>
              <Switch
                checked={settings.general.autoSave}
                onChange={(checked) => updateSettings('general', 'autoSave', checked)}
              />
              {settings.general.autoSave && (
                <Space>
                  <span>每</span>
                  <Input
                    type="number"
                    value={settings.general.autoSaveInterval}
                    onChange={(e) => updateSettings('general', 'autoSaveInterval', parseInt(e.target.value) || 5)}
                    style={{ width: 60 }}
                    min={1}
                    max={60}
                  />
                  <span>分钟</span>
                </Space>
              )}
            </Space>
          </Form.Item>
        </Form>
      )
    },
    {
      key: 'publish',
      label: '发布设置',
      children: (
        <Form layout="vertical">
          <Form.Item label="默认发布平台">
            <Select
              mode="multiple"
              value={settings.publish.defaultPlatforms}
              onChange={(value) => updateSettings('publish', 'defaultPlatforms', value)}
            >
              {PLATFORMS.map(platform => (
                <Select.Option key={platform.id} value={platform.id}>
                  {platform.icon} {platform.name}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item label="发布前模拟">
            <Switch
              checked={settings.publish.simulateBeforePublish}
              onChange={(checked) => updateSettings('publish', 'simulateBeforePublish', checked)}
            />
            <Paragraph type="secondary" style={{ margin: '4px 0 0 0' }}>
              发布前先进行模拟发布，确认无误后再正式发布
            </Paragraph>
          </Form.Item>
          <Form.Item label="失败重试">
            <Space>
              <Switch
                checked={settings.publish.retryOnFailure}
                onChange={(checked) => updateSettings('publish', 'retryOnFailure', checked)}
              />
              {settings.publish.retryOnFailure && (
                <Space>
                  <span>最多重试</span>
                  <Input
                    type="number"
                    value={settings.publish.maxRetries}
                    onChange={(e) => updateSettings('publish', 'maxRetries', parseInt(e.target.value) || 3)}
                    style={{ width: 60 }}
                    min={1}
                    max={10}
                  />
                  <span>次</span>
                </Space>
              )}
            </Space>
          </Form.Item>
        </Form>
      )
    }
  ]

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <Title level={2} style={{ margin: 0 }}>设置</Title>
          <Paragraph type="secondary" style={{ margin: 0 }}>配置应用参数和偏好</Paragraph>
        </div>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={handleReset}>
            重置默认
          </Button>
          <Button type="primary" icon={<SaveOutlined />} onClick={handleSave} loading={loading}>
            保存设置
          </Button>
        </Space>
      </div>

      <Card>
        <Tabs items={tabItems} />
      </Card>
    </div>
  )
}

export default SettingsPage
