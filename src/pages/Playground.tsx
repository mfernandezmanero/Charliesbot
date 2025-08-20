import { useState, useRef, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { 
  Send, 
  Bot, 
  User, 
  Settings, 
  RotateCcw, 
  Save,
  Zap,
  Brain,
  MessageSquare
} from 'lucide-react'
import { playgroundAPI } from '../services/api'
import toast from 'react-hot-toast'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

interface PlaygroundSettings {
  temperature: number
  maxTokens: number
  systemPrompt: string
  enableRAG: boolean
  ragSimilarityThreshold: number
  ragMaxResults: number
}

const defaultSettings: PlaygroundSettings = {
  temperature: 0.7,
  maxTokens: 1000,
  systemPrompt: `You are CharliBot, a helpful AI assistant. You provide accurate, concise, and friendly responses based on the knowledge you have been trained on. 

When answering questions:
- Be helpful and informative
- Stay on topic and relevant
- If you're unsure about something, acknowledge it
- Use the provided context from documents when available
- Maintain a professional yet friendly tone`,
  enableRAG: true,
  ragSimilarityThreshold: 0.7,
  ragMaxResults: 5,
}

export default function Playground() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Hello! I\'m CharliBot. Ask me anything and I\'ll help you based on the documents you\'ve uploaded. This playground lets you test my responses and adjust my settings.',
      timestamp: new Date(),
    }
  ])
  const [inputMessage, setInputMessage] = useState('')
  const [settings, setSettings] = useState<PlaygroundSettings>(defaultSettings)
  const [showSettings, setShowSettings] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const queryClient = useQueryClient()

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Fetch playground settings
  const { isLoading: settingsLoading } = useQuery(
    'playground-settings',
    () => playgroundAPI.getSettings().then(res => res.data),
    {
      onSuccess: (data) => {
        setSettings({ ...defaultSettings, ...data })
      },
    }
  )

  // Send message mutation
  const sendMessageMutation = useMutation(
    (message: string) => playgroundAPI.sendMessage(message, { settings }),
    {
      onSuccess: (response) => {
        const assistantMessage: Message = {
          id: Date.now().toString() + '-assistant',
          role: 'assistant',
          content: response.data.message,
          timestamp: new Date(),
        }
        setMessages(prev => [...prev, assistantMessage])
        setIsLoading(false)
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.message || 'Failed to send message')
        setIsLoading(false)
      },
    }
  )

  // Save settings mutation
  const saveSettingsMutation = useMutation(playgroundAPI.updateSettings, {
    onSuccess: () => {
      queryClient.invalidateQueries('playground-settings')
      toast.success('Settings saved successfully!')
      setShowSettings(false)
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to save settings')
    },
  })

  const handleSendMessage = () => {
    if (!inputMessage.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString() + '-user',
      role: 'user',
      content: inputMessage.trim(),
      timestamp: new Date(),
    }

    setMessages(prev => [...prev, userMessage])
    setInputMessage('')
    setIsLoading(true)
    sendMessageMutation.mutate(inputMessage.trim())
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const clearChat = () => {
    setMessages([{
      id: '1',
      role: 'assistant',
      content: 'Hello! I\'m CharliBot. Ask me anything and I\'ll help you based on the documents you\'ve uploaded.',
      timestamp: new Date(),
    }])
  }

  const saveSettings = () => {
    saveSettingsMutation.mutate(settings)
  }

  const resetSettings = () => {
    setSettings(defaultSettings)
  }

  if (settingsLoading) {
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
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-xl font-semibold text-secondary-900 mb-2">Playground</h2>
            <p className="text-secondary-600">
              Test your ChatBot's responses and fine-tune its behavior. Adjust the settings to optimize performance for your specific use case.
            </p>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="btn-secondary flex items-center"
            >
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </button>
            <button
              onClick={clearChat}
              className="btn-secondary flex items-center"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Clear Chat
            </button>
          </div>
        </div>

        {/* Settings Panel */}
        {showSettings && (
          <div className="border-t border-secondary-200 pt-6 mt-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-secondary-900 flex items-center">
                  <Brain className="w-5 h-5 mr-2" />
                  AI Behavior
                </h3>

                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Temperature: {settings.temperature}
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.1"
                    value={settings.temperature}
                    onChange={(e) => setSettings(prev => ({ ...prev, temperature: parseFloat(e.target.value) }))}
                    className="w-full h-2 bg-secondary-200 rounded-lg appearance-none cursor-pointer slider"
                  />
                  <div className="flex justify-between text-xs text-secondary-500 mt-1">
                    <span>Focused</span>
                    <span>Creative</span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Max Response Length
                  </label>
                  <select
                    value={settings.maxTokens}
                    onChange={(e) => setSettings(prev => ({ ...prev, maxTokens: parseInt(e.target.value) }))}
                    className="input-field"
                  >
                    <option value={500}>Short (500 tokens)</option>
                    <option value={1000}>Medium (1000 tokens)</option>
                    <option value={2000}>Long (2000 tokens)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    System Prompt
                  </label>
                  <textarea
                    value={settings.systemPrompt}
                    onChange={(e) => setSettings(prev => ({ ...prev, systemPrompt: e.target.value }))}
                    className="input-field h-32 resize-none"
                    placeholder="Define how your bot should behave..."
                  />
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-lg font-medium text-secondary-900 flex items-center">
                  <Zap className="w-5 h-5 mr-2" />
                  RAG Settings
                </h3>

                <div className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    id="enableRAG"
                    checked={settings.enableRAG}
                    onChange={(e) => setSettings(prev => ({ ...prev, enableRAG: e.target.checked }))}
                    className="w-4 h-4 text-primary-600 bg-secondary-100 border-secondary-300 rounded focus:ring-primary-500"
                  />
                  <label htmlFor="enableRAG" className="text-sm font-medium text-secondary-700">
                    Enable RAG (Retrieval Augmented Generation)
                  </label>
                </div>

                {settings.enableRAG && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-secondary-700 mb-2">
                        Similarity Threshold: {settings.ragSimilarityThreshold}
                      </label>
                      <input
                        type="range"
                        min="0.3"
                        max="1"
                        step="0.1"
                        value={settings.ragSimilarityThreshold}
                        onChange={(e) => setSettings(prev => ({ ...prev, ragSimilarityThreshold: parseFloat(e.target.value) }))}
                        className="w-full h-2 bg-secondary-200 rounded-lg appearance-none cursor-pointer slider"
                      />
                      <div className="flex justify-between text-xs text-secondary-500 mt-1">
                        <span>Loose</span>
                        <span>Strict</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-secondary-700 mb-2">
                        Max Retrieved Results
                      </label>
                      <select
                        value={settings.ragMaxResults}
                        onChange={(e) => setSettings(prev => ({ ...prev, ragMaxResults: parseInt(e.target.value) }))}
                        className="input-field"
                      >
                        <option value={3}>3 results</option>
                        <option value={5}>5 results</option>
                        <option value={10}>10 results</option>
                      </select>
                    </div>
                  </>
                )}

                <div className="bg-secondary-50 p-4 rounded-lg">
                  <h4 className="text-sm font-medium text-secondary-900 mb-2">Tips for Better Results</h4>
                  <ul className="text-sm text-secondary-600 space-y-1">
                    <li>• Lower temperature for more consistent responses</li>
                    <li>• Higher similarity threshold for more accurate context</li>
                    <li>• Adjust system prompt to match your brand voice</li>
                    <li>• Enable RAG to use your uploaded documents</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-6 mt-6 border-t border-secondary-200">
              <button
                onClick={resetSettings}
                className="btn-secondary flex items-center text-red-600 hover:bg-red-50"
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                Reset to Default
              </button>

              <button
                onClick={saveSettings}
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
        )}
      </div>

      {/* Chat Interface */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-secondary-900 flex items-center">
            <MessageSquare className="w-5 h-5 mr-2" />
            Test Chat
          </h3>
          <div className="text-sm text-secondary-600">
            {messages.length - 1} message{messages.length !== 2 ? 's' : ''} sent
          </div>
        </div>

        {/* Messages */}
        <div className="bg-secondary-50 rounded-lg p-4 h-96 overflow-y-auto mb-4">
          <div className="space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex items-start space-x-3 ${
                  message.role === 'user' ? 'flex-row-reverse space-x-reverse' : ''
                }`}
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                  message.role === 'user' 
                    ? 'bg-primary-600 text-white' 
                    : 'bg-white border border-secondary-200'
                }`}>
                  {message.role === 'user' ? (
                    <User className="w-4 h-4" />
                  ) : (
                    <Bot className="w-4 h-4 text-primary-600" />
                  )}
                </div>
                
                <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                  message.role === 'user'
                    ? 'bg-primary-600 text-white'
                    : 'bg-white border border-secondary-200'
                }`}>
                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                  <p className={`text-xs mt-1 ${
                    message.role === 'user' ? 'text-primary-100' : 'text-secondary-500'
                  }`}>
                    {message.timestamp.toLocaleTimeString()}
                  </p>
                </div>
              </div>
            ))}
            
            {isLoading && (
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-white border border-secondary-200">
                  <Bot className="w-4 h-4 text-primary-600" />
                </div>
                <div className="bg-white border border-secondary-200 px-4 py-2 rounded-lg">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-secondary-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-secondary-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-secondary-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input */}
        <div className="flex space-x-3">
          <textarea
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type your message here..."
            className="input-field flex-1 resize-none h-12"
            rows={1}
          />
          <button
            onClick={handleSendMessage}
            disabled={!inputMessage.trim() || isLoading}
            className="btn-primary px-6 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}