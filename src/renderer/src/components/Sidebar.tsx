import { Layout, Menu } from 'antd'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  EditOutlined,
  FileTextOutlined,
  ClockCircleOutlined,
  CloudServerOutlined,
  HistoryOutlined,
  SettingOutlined
} from '@ant-design/icons'

const { Sider } = Layout

const menuItems = [
  {
    key: '/',
    icon: <EditOutlined />,
    label: '内容编辑'
  },
  {
    key: '/drafts',
    icon: <FileTextOutlined />,
    label: '草稿箱'
  },
  {
    key: '/scheduled',
    icon: <ClockCircleOutlined />,
    label: '定时发布'
  },
  {
    key: '/platforms',
    icon: <CloudServerOutlined />,
    label: '平台管理'
  },
  {
    key: '/history',
    icon: <HistoryOutlined />,
    label: '发布历史'
  },
  {
    key: '/settings',
    icon: <SettingOutlined />,
    label: '设置'
  }
]

function Sidebar() {
  const navigate = useNavigate()
  const location = useLocation()

  return (
    <Sider
      width={220}
      style={{
        background: '#001529',
        height: '100vh',
        position: 'fixed',
        left: 0,
        top: 0,
        bottom: 0
      }}
    >
      <div
        style={{
          height: 64,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
          fontSize: 20,
          fontWeight: 'bold',
          borderBottom: '1px solid rgba(255,255,255,0.1)'
        }}
      >
        MultiPost
      </div>
      <Menu
        theme="dark"
        mode="inline"
        selectedKeys={[location.pathname]}
        items={menuItems}
        onClick={({ key }) => navigate(key)}
        style={{ borderRight: 0 }}
      />
    </Sider>
  )
}

export default Sidebar
