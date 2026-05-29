import { Card, Typography, List, Tag, Button, Space } from 'antd'
import { CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons'

const { Title, Paragraph } = Typography

const platforms = [
  {
    name: '微信公众号',
    status: 'disconnected',
    description: '图文消息发布',
    icon: '💬'
  },
  {
    name: '知乎',
    status: 'disconnected',
    description: '专栏文章发布',
    icon: '📘'
  },
  {
    name: 'B站',
    status: 'disconnected',
    description: '动态/专栏发布',
    icon: '📺'
  },
  {
    name: '小红书',
    status: 'disconnected',
    description: '图文笔记发布',
    icon: '📕'
  }
]

function PlatformsPage() {
  return (
    <div>
      <Title level={2}>平台管理</Title>
      <Paragraph>管理你的各平台账号，登录后即可一键发布内容。</Paragraph>
      <List
        grid={{ gutter: 16, column: 2 }}
        dataSource={platforms}
        renderItem={(item) => (
          <List.Item>
            <Card
              hoverable
              style={{ height: '100%' }}
            >
              <Space direction="vertical" style={{ width: '100%' }}>
                <Space>
                  <span style={{ fontSize: 32 }}>{item.icon}</span>
                  <div>
                    <Title level={4} style={{ margin: 0 }}>{item.name}</Title>
                    <Paragraph type="secondary" style={{ margin: 0 }}>{item.description}</Paragraph>
                  </div>
                </Space>
                <div style={{ marginTop: 16 }}>
                  {item.status === 'connected' ? (
                    <Tag icon={<CheckCircleOutlined />} color="success">已连接</Tag>
                  ) : (
                    <Tag icon={<CloseCircleOutlined />} color="default">未连接</Tag>
                  )}
                  <Button type="primary" size="small" style={{ marginLeft: 8 }}>
                    {item.status === 'connected' ? '管理' : '登录'}
                  </Button>
                </div>
              </Space>
            </Card>
          </List.Item>
        )}
      />
    </div>
  )
}

export default PlatformsPage
