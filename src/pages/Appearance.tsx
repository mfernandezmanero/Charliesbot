import { useState, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { useDropzone } from 'react-dropzone'
import { 
  Bot, 
  Upload, 
  Palette, 
  RotateCcw, 
  Save, 
  Eye,
  MessageCircle,
  X
} from 'lucide-react'
import { appearanceAPI } from '../services/api'
import toast from 'react-hot-toast'

interface AppearanceSettings {
  botName: string
  chatBubbleStyle: 'modern' | 'classic' | 'minimal'
  avatarUrl?: string
  headerColor: string
  primaryColor: string
  textColor: string
  backgroundColor: string
  borderRadius: 'none' | 'small' | 'medium' | 'large'
}

const defaultSettings: AppearanceSettings = {
  botName: 'CharliBot',
  chatBubbleStyle: 'modern',
  headerColor: '#3b82f6',
  primaryColor: '#3b82f6',
  textColor: '#1f2937',
  backgroundColor: '#ffffff',
  borderRadius: 'medium',
}

const chatBubbleStyles = [
  { id: 'modern', name: 'Modern', description: 'Sleek with subtle shadows' },
  { id: 'classic', name: 'Classic', description: 'Traditional chat appearance' },
  { id: 'minimal', name: 'Minimal', description: 'Clean and simple design' },
]

const borderRadiusOptions = [
  { id: 'none', name: 'None', value: '0px' },
  { id: 'small', name: 'Small', value: '4px' },
  { id: 'medium', name: 'Medium', value: '8px' },
  { id: 'large', name: 'Large', value: '16px' },
]

export default function Appearance() {
  const [settings, setSettings] = useState<AppearanceSettings>(defaultSettings)
  const [showPreview, setShowPreview] = useState(false)
  const queryClient = useQueryClient()

  // Fetch current settings
  const { isLoading } = useQuery(
    'appearance-settings',
    () => appearanceAPI.getSettings().then(res => res.data),
    {
      onSuccess: (data) => {
        setSettings({ ...defaultSettings, ...data })
      },
    }
  )

  // Save settings mutation
  const saveSettingsMutation = useMutation(appearanceAPI.updateSettings, {
    onSuccess: () => {
      queryClient.invalidateQueries('appearance-settings')
      toast.success('Settings saved successfully!')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to save settings')
    },
  })

  // Upload avatar mutation
  const uploadAvatarMutation = useMutation(appearanceAPI.uploadAvatar, {
    onSuccess: (response) => {
      setSettings(prev => ({ ...prev, avatarUrl: response.data.avatarUrl }))
      toast.success('Avatar uploaded successfully!')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to upload avatar')
    },
  })

  // Reset settings mutation
  const resetSettingsMutation = useMutation(appearanceAPI.resetSettings, {
    onSuccess: () => {
      setSettings(defaultSettings)
      queryClient.invalidateQueries('appearance-settings')
      toast.success('Settings reset to default!')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to reset settings')
    },
  })

  // Avatar upload dropzone
  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      uploadAvatarMutation.mutate(acceptedFiles[0])
    }
  }, [uploadAvatarMutation])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp']
    },
    multiple: false,
    maxSize: 5 * 1024 * 1024, // 5MB
  })

  const handleSave = () => {
    saveSettingsMutation.mutate(settings)
  }

  const handleReset = () => {
    if (window.confirm('Are you sure you want to reset all appearance settings to default?')) {
      resetSettingsMutation.mutate()
    }
  }

  const ChatPreview = () => (
    <div className="bg-secondary-100 p-4 rounded-lg">
      <div 
        className="bg-white rounded-lg shadow-lg max-w-sm mx-auto"
        style={{
          borderRadius: borderRadiusOptions.find(r => r.id === settings.borderRadius)?.value
        }}
      >
        {/* Header */}
        <div 
          className="px-4 py-3 rounded-t-lg flex items-center space-x-3"
          style={{ 
            backgroundColor: settings.headerColor,
            borderRadius: `${borderRadiusOptions.find(r => r.id === settings.borderRadius)?.value} ${borderRadiusOptions.find(r => r.id === settings.borderRadius)?.value} 0 0`
          }}
        >
          <div className="w-8 h-8 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
            {settings.avatarUrl ? (
              <img 
                src={settings.avatarUrl} 
                alt="Bot Avatar" 
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              <Bot className="w-5 h-5 text-white" />
            )}
          </div>
          <div>
            <h4 className="text-white font-medium">{settings.botName}</h4>
            <p className="text-white text-xs opacity-80">Online</p>
          </div>
        </div>

        {/* Chat Messages */}
        <div className="p-4 space-y-3" style={{ backgroundColor: settings.backgroundColor }}>
          <div className="flex items-start space-x-2">
            <div className="w-6 h-6 bg-secondary-200 rounded-full flex items-center justify-center flex-shrink-0">
              {settings.avatarUrl ? (
                <img 
                  src={settings.avatarUrl} 
                  alt="Bot Avatar" 
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                <Bot className="w-3 h-3 text-secondary-600" />
              )}
            </div>
            <div 
              className={`px-3 py-2 rounded-lg max-w-xs ${
                settings.chatBubbleStyle === 'modern' ? 'shadow-sm' :
                settings.chatBubbleStyle === 'classic' ? 'border' : ''
              }`}
              style={{ 
                backgroundColor: settings.primaryColor + '10',
                color: settings.textColor,
                borderRadius: settings.chatBubbleStyle === 'minimal' ? '4px' : '12px'
              }}
            >
              <p className="text-sm">Hello! How can I help you today?</p>
            </div>
          </div>

          <div className="flex justify-end">
            <div 
              className={`px-3 py-2 rounded-lg max-w-xs ${
                settings.chatBubbleStyle === 'modern' ? 'shadow-sm' :
                settings.chatBubbleStyle === 'classic' ? 'border' : ''
              }`}
              style={{ 
                backgroundColor: settings.primaryColor,
                borderRadius: settings.chatBubbleStyle === 'minimal' ? '4px' : '12px'
              }}
            >
              <p className="text-sm text-white">I need help with my account</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="card">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h2 className="text-xl font-semibold text-secondary-900 mb-2">Bot Appearance</h2>
            <p className="text-secondary-600">
              Customize how your ChatBot looks and feels to match your brand and website design.
            </p>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={() => setShowPreview(!showPreview)}
              className="btn-secondary flex items-center"
            >
              <Eye className="w-4 h-4 mr-2" />
              {showPreview ? 'Hide' : 'Show'} Preview
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Settings */}
          <div className="space-y-6">
            {/* Bot Name */}
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-2">
                Bot Name
              </label>
              <input
                type="text"
                value={settings.botName}
                onChange={(e) => setSettings(prev => ({ ...prev, botName: e.target.value }))}
                className="input-field"
                placeholder="Enter bot name"
              />
              <p className="text-xs text-secondary-500 mt-1">
                This name will be displayed in the chat header
              </p>
            </div>

            {/* Chat Bubble Style */}
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-3">
                Chat Bubble Style
              </label>
              <div className="grid grid-cols-1 gap-3">
                {chatBubbleStyles.map((style) => (
                  <div
                    key={style.id}
                    className={`p-3 border rounded-lg cursor-pointer transition-colors duration-200 ${
                      settings.chatBubbleStyle === style.id
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-secondary-200 hover:border-secondary-300'
                    }`}
                    onClick={() => setSettings(prev => ({ ...prev, chatBubbleStyle: style.id as any }))}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-secondary-900">{style.name}</h4>
                        <p className="text-sm text-secondary-600">{style.description}</p>
                      </div>
                      <div className={`w-4 h-4 rounded-full border-2 ${
                        settings.chatBubbleStyle === style.id
                          ? 'border-primary-500 bg-primary-500'
                          : 'border-secondary-300'
                      }`}>
                        {settings.chatBubbleStyle === style.id && (
                          <div className="w-full h-full rounded-full bg-white scale-50"></div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Avatar Upload */}
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-3">
                Bot Avatar
              </label>
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors duration-200 ${
                  isDragActive
                    ? 'border-primary-500 bg-primary-50'
                    : 'border-secondary-300 hover:border-primary-400'
                }`}
              >
                <input {...getInputProps()} />
                {settings.avatarUrl ? (
                  <div className="space-y-3">
                    <img 
                      src={settings.avatarUrl} 
                      alt="Bot Avatar" 
                      className="w-16 h-16 rounded-full mx-auto object-cover"
                    />
                    <p className="text-sm text-secondary-600">Click or drag to replace avatar</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <Upload className="w-12 h-12 text-secondary-400 mx-auto" />
                    <div>
                      <p className="text-secondary-700 font-medium">Upload bot avatar</p>
                      <p className="text-sm text-secondary-500">PNG, JPG, GIF up to 5MB</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Colors */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-secondary-700 mb-2">
                  Header Color
                </label>
                <div className="flex items-center space-x-3">
                  <input
                    type="color"
                    value={settings.headerColor}
                    onChange={(e) => setSettings(prev => ({ ...prev, headerColor: e.target.value }))}
                    className="w-12 h-10 border border-secondary-300 rounded cursor-pointer"
                  />
                  <input
                    type="text"
                    value={settings.headerColor}
                    onChange={(e) => setSettings(prev => ({ ...prev, headerColor: e.target.value }))}
                    className="input-field flex-1 font-mono text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-secondary-700 mb-2">
                  Primary Color
                </label>
                <div className="flex items-center space-x-3">
                  <input
                    type="color"
                    value={settings.primaryColor}
                    onChange={(e) => setSettings(prev => ({ ...prev, primaryColor: e.target.value }))}
                    className="w-12 h-10 border border-secondary-300 rounded cursor-pointer"
                  />
                  <input
                    type="text"
                    value={settings.primaryColor}
                    onChange={(e) => setSettings(prev => ({ ...prev, primaryColor: e.target.value }))}
                    className="input-field flex-1 font-mono text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Border Radius */}
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-3">
                Border Radius
              </label>
              <div className="grid grid-cols-4 gap-2">
                {borderRadiusOptions.map((option) => (
                  <button
                    key={option.id}
                    onClick={() => setSettings(prev => ({ ...prev, borderRadius: option.id as any }))}
                    className={`p-3 text-sm border rounded-lg transition-colors duration-200 ${
                      settings.borderRadius === option.id
                        ? 'border-primary-500 bg-primary-50 text-primary-700'
                        : 'border-secondary-200 hover:border-secondary-300'
                    }`}
                  >
                    {option.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Preview */}
          {showPreview && (
            <div className="lg:sticky lg:top-6">
              <h3 className="text-lg font-medium text-secondary-900 mb-4">Live Preview</h3>
              <ChatPreview />
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between pt-6 mt-6 border-t border-secondary-200">
          <button
            onClick={handleReset}
            disabled={resetSettingsMutation.isLoading}
            className="btn-secondary flex items-center text-red-600 hover:bg-red-50"
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            Reset to Default
          </button>

          <button
            onClick={handleSave}
            disabled={saveSettingsMutation.isLoading}
            className="btn-primary flex items-center"
          >
            {saveSettingsMutation.isLoading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            Save Settings
          </button>
        </div>
      </div>
    </div>
  )
}