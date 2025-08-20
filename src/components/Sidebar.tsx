import { Link, useLocation } from 'react-router-dom'
import { 
  Database, 
  Palette, 
  Play, 
  MessageSquare, 
  Code, 
  User,
  X,
  Bot
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
}

const menuItems = [
  {
    path: '/data-source',
    label: 'Data Source',
    icon: Database,
    description: 'Crawl and process documents'
  },
  {
    path: '/appearance',
    label: 'Appearance',
    icon: Palette,
    description: 'Customize bot appearance'
  },
  {
    path: '/playground',
    label: 'Playground',
    icon: Play,
    description: 'Test and tune your bot'
  },
  {
    path: '/conversation-logs',
    label: 'Conversation Logs',
    icon: MessageSquare,
    description: 'Track bot conversations'
  },
  {
    path: '/integration',
    label: 'Integration',
    icon: Code,
    description: 'Deploy your bot'
  },
  {
    path: '/profile',
    label: 'User Profile',
    icon: User,
    description: 'Manage your account'
  }
]

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const location = useLocation()
  const { user, logout } = useAuth()

  return (
    <>
      {/* Desktop sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:z-50 lg:flex lg:w-64 lg:flex-col">
        <div className="flex grow flex-col gap-y-5 overflow-y-auto bg-white border-r border-secondary-200 px-6 py-4">
          <div className="flex h-16 shrink-0 items-center">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center">
                <Bot className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-secondary-900">CharliBot</h1>
                <p className="text-sm text-secondary-500">AI RAG Assistant</p>
              </div>
            </div>
          </div>
          
          <nav className="flex flex-1 flex-col">
            <ul role="list" className="flex flex-1 flex-col gap-y-7">
              <li>
                <ul role="list" className="-mx-2 space-y-1">
                  {menuItems.map((item) => {
                    const Icon = item.icon
                    const isActive = location.pathname === item.path
                    
                    return (
                      <li key={item.path}>
                        <Link
                          to={item.path}
                          className={`sidebar-item ${isActive ? 'active' : ''}`}
                        >
                          <Icon className="w-5 h-5 mr-3" />
                          <div>
                            <div className="font-medium">{item.label}</div>
                            <div className="text-xs text-secondary-500">{item.description}</div>
                          </div>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </li>
              
              <li className="mt-auto">
                <div className="border-t border-secondary-200 pt-4">
                  <div className="flex items-center px-3 py-2 text-sm">
                    <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center mr-3">
                      <User className="w-4 h-4 text-primary-600" />
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-secondary-900">{user?.name}</div>
                      <div className="text-xs text-secondary-500">{user?.email}</div>
                    </div>
                  </div>
                  <button
                    onClick={logout}
                    className="w-full mt-2 text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors duration-200"
                  >
                    Log Out
                  </button>
                </div>
              </li>
            </ul>
          </nav>
        </div>
      </div>

      {/* Mobile sidebar */}
      <div className={`lg:hidden fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-secondary-200 transform transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex grow flex-col gap-y-5 overflow-y-auto px-6 py-4">
          <div className="flex h-16 shrink-0 items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center">
                <Bot className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-secondary-900">CharliBot</h1>
                <p className="text-sm text-secondary-500">AI RAG Assistant</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-secondary-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          
          <nav className="flex flex-1 flex-col">
            <ul role="list" className="flex flex-1 flex-col gap-y-7">
              <li>
                <ul role="list" className="-mx-2 space-y-1">
                  {menuItems.map((item) => {
                    const Icon = item.icon
                    const isActive = location.pathname === item.path
                    
                    return (
                      <li key={item.path}>
                        <Link
                          to={item.path}
                          onClick={onClose}
                          className={`sidebar-item ${isActive ? 'active' : ''}`}
                        >
                          <Icon className="w-5 h-5 mr-3" />
                          <div>
                            <div className="font-medium">{item.label}</div>
                            <div className="text-xs text-secondary-500">{item.description}</div>
                          </div>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </li>
              
              <li className="mt-auto">
                <div className="border-t border-secondary-200 pt-4">
                  <div className="flex items-center px-3 py-2 text-sm">
                    <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center mr-3">
                      <User className="w-4 h-4 text-primary-600" />
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-secondary-900">{user?.name}</div>
                      <div className="text-xs text-secondary-500">{user?.email}</div>
                    </div>
                  </div>
                  <button
                    onClick={logout}
                    className="w-full mt-2 text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors duration-200"
                  >
                    Log Out
                  </button>
                </div>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </>
  )
}