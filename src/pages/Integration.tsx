import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { 
  Code, 
  ExternalLink, 
  Search, 
  Copy, 
  Check,
  Eye,
  Settings,
  Globe,
  MessageSquare,
  Zap
} from 'lucide-react'
import { integrationAPI } from '../services/api'
import toast from 'react-hot-toast'

interface IntegrationSettings {
  widgetPosition: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'
  widgetSize: 'small' | 'medium' | 'large'
  allowedDomains: string[]
  enableBranding: boolean
  customCSS: string
}

const defaultSettings: IntegrationSettings = {
  widgetPosition: 'bottom-right',
  widgetSize: 'medium',
  allowedDomains: [],
  enableBranding: true,
  customCSS: '',
}

export default function Integration() {
  const [activeTab, setActiveTab] = useState<'widget' | 'webpage' | 'search'>('widget')
  const [copiedCode, setCopiedCode] = useState<string | null>(null)
  const [settings, setSettings] = useState<IntegrationSettings>(defaultSettings)
  const [showSettings, setShowSettings] = useState(false)
  const [newDomain, setNewDomain] = useState('')
  const queryClient = useQueryClient()

  // Fetch integration codes
  const { data: widgetCode } = useQuery(
    'widget-code',
    () => integrationAPI.getWidgetCode().then(res => res.data.code),
    { enabled: activeTab === 'widget' }
  )

  const { data: webpageCode } = useQuery(
    'webpage-code',
    () => integrationAPI.getWebpageCode().then(res => res.data.code),
    { enabled: activeTab === 'webpage' }
  )

  const { data: searchCode } = useQuery(
    'search-code',
    () => integrationAPI.getSearchCode().then(res => res.data.code),
    { enabled: activeTab === 'search' }
  )

  // Save settings mutation
  const saveSettingsMutation = useMutation(integrationAPI.updateIntegrationSettings, {
    onSuccess: () => {
      queryClient.invalidateQueries(['widget-code', 'webpage-code', 'search-code'])
      toast.success('Integration settings saved!')
      setShowSettings(false)
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to save settings')
    },
  })

  const copyToClipboard = async (code: string, type: string) => {
    try {
      await navigator.clipboard.writeText(code)
      setCopiedCode(type)
      toast.success('Code copied to clipboard!')
      setTimeout(() => setCopiedCode(null), 2000)
    } catch (error) {
      toast.error('Failed to copy code')
    }
  }

  const addDomain = () => {
    if (newDomain && !settings.allowedDomains.includes(newDomain)) {
      setSettings(prev => ({
        ...prev,
        allowedDomains: [...prev.allowedDomains, newDomain]
      }))
      setNewDomain('')
    }
  }

  const removeDomain = (domain: string) => {
    setSettings(prev => ({
      ...prev,
      allowedDomains: prev.allowedDomains.filter(d => d !== domain)
    }))
  }

  const saveSettings = () => {
    saveSettingsMutation.mutate(settings)
  }

  const integrationTabs = [
    {
      id: 'widget',
      label: 'Chat Widget',
      icon: MessageSquare,
      description: 'Floating chat widget for your website'
    },
    {
      id: 'webpage',
      label: 'Dedicated Page',
      icon: Globe,
      description: 'Full-page chat interface'
    },
    {
      id: 'search',
      label: 'Search Function',
      icon: Search,
      description: 'Semantic search for your content'
    }
  ]

  const getActiveCode = () => {
    switch (activeTab) {
      case 'widget':
        return widgetCode || '<!-- Widget code will appear here -->'
      case 'webpage':
        return webpageCode || '<!-- Webpage code will appear here -->'
      case 'search':
        return searchCode || '<!-- Search code will appear here -->'
      default:
        return ''
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="card">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h2 className="text-xl font-semibold text-secondary-900 mb-2">Integration Options</h2>
            <p className="text-secondary-600">
              Choose how you want to integrate your ChatBot into your website. Each option provides different user experiences and use cases.
            </p>
          </div>
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="btn-secondary flex items-center"
          >
            <Settings className="w-4 h-4 mr-2" />
            Settings
          </button>
        </div>

        {/* Integration Tabs */}
        <div className="grid md:grid-cols-3 gap-4 mb-6">
          {integrationTabs.map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`p-4 text-left border rounded-lg transition-colors duration-200 ${
                  activeTab === tab.id
                    ? 'border-primary-500 bg-primary-50'
                    : 'border-secondary-200 hover:border-secondary-300'
                }`}
              >
                <div className="flex items-center mb-2">
                  <Icon className={`w-5 h-5 mr-2 ${
                    activeTab === tab.id ? 'text-primary-600' : 'text-secondary-600'
                  }`} />
                  <h3 className={`font-medium ${
                    activeTab === tab.id ? 'text-primary-900' : 'text-secondary-900'
                  }`}>
                    {tab.label}
                  </h3>
                </div>
                <p className="text-sm text-secondary-600">{tab.description}</p>
              </button>
            )
          })}
        </div>

        {/* Settings Panel */}
        {showSettings && (
          <div className="border-t border-secondary-200 pt-6 mt-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-secondary-900">Widget Configuration</h3>

                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Widget Position
                  </label>
                  <select
                    value={settings.widgetPosition}
                    onChange={(e) => setSettings(prev => ({ ...prev, widgetPosition: e.target.value as any }))}
                    className="input-field"
                  >
                    <option value="bottom-right">Bottom Right</option>
                    <option value="bottom-left">Bottom Left</option>
                    <option value="top-right">Top Right</option>
                    <option value="top-left">Top Left</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Widget Size
                  </label>
                  <select
                    value={settings.widgetSize}
                    onChange={(e) => setSettings(prev => ({ ...prev, widgetSize: e.target.value as any }))}
                    className="input-field"
                  >
                    <option value="small">Small</option>
                    <option value="medium">Medium</option>
                    <option value="large">Large</option>
                  </select>
                </div>

                <div className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    id="enableBranding"
                    checked={settings.enableBranding}
                    onChange={(e) => setSettings(prev => ({ ...prev, enableBranding: e.target.checked }))}
                    className="w-4 h-4 text-primary-600 bg-secondary-100 border-secondary-300 rounded focus:ring-primary-500"
                  />
                  <label htmlFor="enableBranding" className="text-sm font-medium text-secondary-700">
                    Show "Powered by CharliBot" branding
                  </label>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-lg font-medium text-secondary-900">Security & Domains</h3>

                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Allowed Domains
                  </label>
                  <div className="space-y-2">
                    {settings.allowedDomains.map((domain) => (
                      <div key={domain} className="flex items-center justify-between bg-secondary-50 px-3 py-2 rounded-lg">
                        <span className="text-sm text-secondary-900">{domain}</span>
                        <button
                          onClick={() => removeDomain(domain)}
                          className="text-red-600 hover:text-red-700"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    <div className="flex space-x-2">
                      <input
                        type="text"
                        value={newDomain}
                        onChange={(e) => setNewDomain(e.target.value)}
                        placeholder="example.com"
                        className="input-field flex-1"
                        onKeyPress={(e) => e.key === 'Enter' && addDomain()}
                      />
                      <button
                        onClick={addDomain}
                        className="btn-secondary"
                      >
                        Add
                      </button>
                    </div>
                    <p className="text-xs text-secondary-500">
                      Leave empty to allow all domains
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Custom CSS
                  </label>
                  <textarea
                    value={settings.customCSS}
                    onChange={(e) => setSettings(prev => ({ ...prev, customCSS: e.target.value }))}
                    className="input-field h-24 font-mono text-sm"
                    placeholder=".charlibot-widget { /* Your custom styles */ }"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-6 mt-6 border-t border-secondary-200">
              <button
                onClick={saveSettings}
                disabled={saveSettingsMutation.isLoading}
                className="btn-primary flex items-center"
              >
                {saveSettingsMutation.isLoading ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                ) : (
                  <Settings className="w-4 h-4 mr-2" />
                )}
                Save Settings
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Integration Code */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-secondary-900">
            {integrationTabs.find(t => t.id === activeTab)?.label} Code
          </h3>
          <div className="flex space-x-2">
            <button
              onClick={() => copyToClipboard(getActiveCode(), activeTab)}
              className="btn-secondary flex items-center"
            >
              {copiedCode === activeTab ? (
                <Check className="w-4 h-4 mr-2 text-green-600" />
              ) : (
                <Copy className="w-4 h-4 mr-2" />
              )}
              {copiedCode === activeTab ? 'Copied!' : 'Copy Code'}
            </button>
          </div>
        </div>

        <div className="bg-secondary-900 rounded-lg p-4 overflow-x-auto">
          <pre className="text-sm text-secondary-100">
            <code>{getActiveCode()}</code>
          </pre>
        </div>

        {/* Integration Instructions */}
        <div className="mt-6 p-4 bg-secondary-50 rounded-lg">
          <h4 className="font-medium text-secondary-900 mb-2">
            How to integrate {integrationTabs.find(t => t.id === activeTab)?.label}:
          </h4>
          
          {activeTab === 'widget' && (
            <ol className="text-sm text-secondary-600 space-y-1 list-decimal list-inside">
              <li>Copy the code above</li>
              <li>Paste it before the closing <code>&lt;/body&gt;</code> tag in your HTML</li>
              <li>The widget will appear as a floating chat button on your website</li>
              <li>Visitors can click to open the chat interface</li>
            </ol>
          )}
          
          {activeTab === 'webpage' && (
            <ol className="text-sm text-secondary-600 space-y-1 list-decimal list-inside">
              <li>Copy the code above</li>
              <li>Create a new HTML page or add it to an existing page</li>
              <li>The chat interface will take up the full container</li>
              <li>Perfect for dedicated support or help pages</li>
            </ol>
          )}
          
          {activeTab === 'search' && (
            <ol className="text-sm text-secondary-600 space-y-1 list-decimal list-inside">
              <li>Copy the code above</li>
              <li>Add it to your search page or knowledge base</li>
              <li>Users can search your content using natural language</li>
              <li>Results are powered by your uploaded documents</li>
            </ol>
          )}
        </div>
      </div>

      {/* Preview */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-secondary-900">
            Live Preview
          </h3>
          <div className="flex items-center space-x-2 text-sm text-secondary-600">
            <Eye className="w-4 h-4" />
            <span>How it will look on your website</span>
          </div>
        </div>

        <div className="bg-secondary-100 p-8 rounded-lg min-h-64 relative">
          {activeTab === 'widget' && (
            <div className={`fixed ${
              settings.widgetPosition === 'bottom-right' ? 'bottom-4 right-4' :
              settings.widgetPosition === 'bottom-left' ? 'bottom-4 left-4' :
              settings.widgetPosition === 'top-right' ? 'top-4 right-4' :
              'top-4 left-4'
            }`}>
              <div className={`bg-primary-600 text-white rounded-full shadow-lg cursor-pointer hover:bg-primary-700 transition-colors duration-200 ${
                settings.widgetSize === 'small' ? 'w-12 h-12' :
                settings.widgetSize === 'large' ? 'w-16 h-16' :
                'w-14 h-14'
              } flex items-center justify-center`}>
                <MessageSquare className={`${
                  settings.widgetSize === 'small' ? 'w-5 h-5' :
                  settings.widgetSize === 'large' ? 'w-7 h-7' :
                  'w-6 h-6'
                }`} />
              </div>
            </div>
          )}

          {activeTab === 'webpage' && (
            <div className="bg-white rounded-lg shadow-lg h-80 flex flex-col">
              <div className="bg-primary-600 text-white p-4 rounded-t-lg">
                <h4 className="font-medium">CharliBot Chat</h4>
              </div>
              <div className="flex-1 p-4 bg-secondary-50">
                <div className="space-y-3">
                  <div className="flex items-start space-x-2">
                    <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                      <MessageSquare className="w-4 h-4 text-primary-600" />
                    </div>
                    <div className="bg-white p-3 rounded-lg shadow-sm max-w-xs">
                      <p className="text-sm">Hello! How can I help you today?</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="p-4 border-t border-secondary-200">
                <div className="flex space-x-2">
                  <input
                    type="text"
                    placeholder="Type your message..."
                    className="flex-1 px-3 py-2 border border-secondary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                    disabled
                  />
                  <button className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700" disabled>
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'search' && (
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h4 className="text-lg font-semibold text-secondary-900 mb-4">Search Knowledge Base</h4>
              <div className="space-y-4">
                <div className="relative">
                  <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-secondary-400" />
                  <input
                    type="text"
                    placeholder="Ask a question or search for information..."
                    className="w-full pl-10 pr-4 py-3 border border-secondary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                    disabled
                  />
                </div>
                <div className="space-y-2">
                  <div className="p-3 bg-secondary-50 rounded-lg">
                    <h5 className="font-medium text-secondary-900">Sample Result 1</h5>
                    <p className="text-sm text-secondary-600">This is how search results will appear...</p>
                  </div>
                  <div className="p-3 bg-secondary-50 rounded-lg">
                    <h5 className="font-medium text-secondary-900">Sample Result 2</h5>
                    <p className="text-sm text-secondary-600">Powered by your uploaded documents...</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="absolute bottom-2 left-2 text-xs text-secondary-500">
            Preview Mode - Not Interactive
          </div>
        </div>

        {settings.enableBranding && (
          <div className="mt-4 text-center">
            <div className="inline-flex items-center space-x-2 text-xs text-secondary-500">
              <Zap className="w-3 h-3" />
              <span>Powered by CharliBot</span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}