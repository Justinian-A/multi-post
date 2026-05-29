import { useState, useEffect, useCallback } from 'react'
import { Card, Typography, Table, Tag, Space, Button, Modal, DatePicker, Select, message, Popconfirm } from 'antd'
import {
  ReloadOutlined,
  DeleteOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  MinusCircleOutlined,
  StopOutlined
} from '@ant-design/icons'
import dayjs from 'dayjs'

const { Title, Paragraph } = Typography

interface ScheduledTask {
  id: number
  draftId: number
  title: string
  platforms: string
  scheduledAt: string
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled'
  result?: string
  createdAt: string
  updatedAt: string
}

interface Draft {
  id: number
  title: string
}

const PLATFORMS = [
  { id: 'zhihu', name: '知乎', icon: '📘', color: 'blue' },
  { id: 'wechat', name: '微信公众号', icon: '💬', color: 'green' },
  { id: 'bilibili', name: 'B站', icon: '📺', color: 'pink' },
  { id: 'xiaohongshu', name: '小红书', icon: '📕', color: 'red' }
]

function ScheduledPage() {
  const [tasks, setTasks] = useState<ScheduledTask[]>([])
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [loading, setLoading] = useState(false)
  const [createModalVisible, setCreateModalVisible] = useState(false)
  const [selectedDraft, setSelectedDraft] = useState<number | null>(null)
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([])
  const [scheduledTime, setScheduledTime] = useState<dayjs.Dayjs | null>(null)

  const loadTasks = useCallback(async () => {
    setLoading(true)
    try {
      const result = await window.electronAPI.scheduled.getAll()
      if (result.success && result.data) {
        setTasks(result.data)
      }
    } catch (error: any) {
      message.error('加载定时任务失败: ' + error.message)
    } finally {
      setLoading(false)
    }
  }, [])

  const loadDrafts = useCallback(async () => {
    try {
      const result = await window.electronAPI.draft.getAll(100)
      if (result.success && result.data) {
        setDrafts(result.data)
      }
    } catch (error) {
      console.error('Failed to load drafts:', error)
    }
  }, [])

  useEffect(() => {
    loadTasks()
    loadDrafts()
  }, [loadTasks, loadDrafts])

  const handleCreate = useCallback(async () => {
    if (!selectedDraft) {
      message.warning('请选择草稿')
      return
    }
    if (selectedPlatforms.length === 0) {
      message.warning('请选择至少一个平台')
      return
    }
    if (!scheduledTime) {
      message.warning('请选择发布时间')
      return
    }

    try {
      const draft = drafts.find(d => d.id === selectedDraft)
      const result = await window.electronAPI.scheduled.create({
        draftId: selectedDraft,
        title: draft?.title || '',
        platforms: selectedPlatforms,
        scheduledAt: scheduledTime.toISOString()
      })

      if (result.success) {
        message.success('定时任务已创建')
        setCreateModalVisible(false)
        setSelectedDraft(null)
        setSelectedPlatforms([])
        setScheduledTime(null)
        loadTasks()
      } else {
        message.error('创建失败: ' + result.error)
      }
    } catch (error: any) {
      message.error('创建失败: ' + error.message)
    }
  }, [selectedDraft, selectedPlatforms, scheduledTime, drafts, loadTasks])

  const handleCancel = useCallback(async (taskId: number) => {
    try {
      const result = await window.electronAPI.scheduled.cancel(taskId)
      if (result.success) {
        message.success('任务已取消')
        loadTasks()
      } else {
        message.error('取消失败: ' + result.error)
      }
    } catch (error: any) {
      message.error('取消失败: ' + error.message)
    }
  }, [loadTasks])

  const handleDelete = useCallback(async (taskId: number) => {
    try {
      const result = await window.electronAPI.scheduled.delete(taskId)
      if (result.success) {
        message.success('任务已删除')
        loadTasks()
      } else {
        message.error('删除失败: ' + result.error)
      }
    } catch (error: any) {
      message.error('删除失败: ' + error.message)
    }
  }, [loadTasks])

  const getStatusTag = (status: string) => {
    switch (status) {
      case 'pending':
        return <Tag icon={<ClockCircleOutlined />} color="default">待执行</Tag>
      case 'running':
        return <Tag icon={<ClockCircleOutlined />} color="processing">执行中</Tag>
      case 'completed':
        return <Tag icon={<CheckCircleOutlined />} color="success">已完成</Tag>
      case 'failed':
        return <Tag icon={<CloseCircleOutlined />} color="error">失败</Tag>
      case 'cancelled':
        return <Tag icon={<StopOutlined />} color="warning">已取消</Tag>
      default:
        return <Tag>{status}</Tag>
    }
  }

  const getPlatformTags = (platformsStr: string) => {
    try {
      const platforms = JSON.parse(platformsStr) as string[]
      return platforms.map(p => {
        const info = PLATFORMS.find(pl => pl.id === p)
        return (
          <Tag key={p} color={info?.color || 'default'}>
            {info?.icon || '📱'} {info?.name || p}
          </Tag>
        )
      })
    } catch {
      return <Tag>{platformsStr}</Tag>
    }
  }

  const columns = [
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true,
      width: 200,
      render: (text: string) => text || '(无标题)'
    },
    {
      title: '发布平台',
      dataIndex: 'platforms',
      key: 'platforms',
      width: 200,
      render: (platforms: string) => (
        <Space size={4} wrap>
          {getPlatformTags(platforms)}
        </Space>
      )
    },
    {
      title: '计划发布时间',
      dataIndex: 'scheduledAt',
      key: 'scheduledAt',
      width: 180,
      render: (text: string) => new Date(text).toLocaleString('zh-CN')
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => getStatusTag(status)
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (text: string) => new Date(text).toLocaleString('zh-CN')
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_: any, record: ScheduledTask) => (
        <Space>
          {record.status === 'pending' && (
            <Popconfirm
              title="确定取消这个定时任务吗？"
              onConfirm={() => handleCancel(record.id)}
              okText="确定"
              cancelText="取消"
            >
              <Button type="link" size="small" icon={<MinusCircleOutlined />}>
                取消
              </Button>
            </Popconfirm>
          )}
          {(record.status === 'completed' || record.status === 'failed' || record.status === 'cancelled') && (
            <Popconfirm
              title="确定删除这条记录吗？"
              onConfirm={() => handleDelete(record.id)}
              okText="确定"
              cancelText="取消"
            >
              <Button type="link" size="small" danger icon={<DeleteOutlined />}>
                删除
              </Button>
            </Popconfirm>
          )}
        </Space>
      )
    }
  ]

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <Title level={2} style={{ margin: 0 }}>定时发布</Title>
          <Paragraph type="secondary" style={{ margin: 0 }}>管理定时发布任务</Paragraph>
        </div>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={loadTasks}>
            刷新
          </Button>
          <Button type="primary" icon={<ClockCircleOutlined />} onClick={() => setCreateModalVisible(true)}>
            创建定时任务
          </Button>
        </Space>
      </div>

      <Card>
        <Table
          columns={columns}
          dataSource={tasks}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 10 }}
          locale={{ emptyText: '暂无定时任务' }}
        />
      </Card>

      {/* 创建定时任务弹窗 */}
      <Modal
        title="创建定时任务"
        open={createModalVisible}
        onOk={handleCreate}
        onCancel={() => setCreateModalVisible(false)}
        okText="创建"
        cancelText="取消"
      >
        <Space direction="vertical" style={{ width: '100%' }} size="large">
          <div>
            <Paragraph strong>选择草稿</Paragraph>
            <Select
              placeholder="请选择草稿"
              style={{ width: '100%' }}
              value={selectedDraft}
              onChange={setSelectedDraft}
            >
              {drafts.map(draft => (
                <Select.Option key={draft.id} value={draft.id}>
                  {draft.title || `(草稿 #${draft.id})`}
                </Select.Option>
              ))}
            </Select>
          </div>

          <div>
            <Paragraph strong>选择发布平台</Paragraph>
            <Select
              mode="multiple"
              placeholder="请选择平台"
              style={{ width: '100%' }}
              value={selectedPlatforms}
              onChange={setSelectedPlatforms}
            >
              {PLATFORMS.map(platform => (
                <Select.Option key={platform.id} value={platform.id}>
                  {platform.icon} {platform.name}
                </Select.Option>
              ))}
            </Select>
          </div>

          <div>
            <Paragraph strong>选择发布时间</Paragraph>
            <DatePicker
              showTime
              format="YYYY-MM-DD HH:mm:ss"
              placeholder="请选择发布时间"
              style={{ width: '100%' }}
              value={scheduledTime}
              onChange={setScheduledTime}
              disabledDate={(current) => current && current.isBefore(dayjs().startOf('day'))}
            />
          </div>
        </Space>
      </Modal>
    </div>
  )
}

export default ScheduledPage
