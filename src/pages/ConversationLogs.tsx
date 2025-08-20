import { useState } from 'react'
import { useQuery } from 'react-query'
import { 
  MessageSquare, 
  Download, 
  Search, 
  Filter, 
  Calendar,
  User,
  Bot,
  Clock,
  ExternalLink,
  ChevronDown,
  ChevronRight
} from 'lucide-react'
import { conversationAPI } from '../services/api'
import toast from 'react-hot-toast'

interface Conversation {
  id: string
  userId?: string
  userEmail?: string
  startedAt: string
  endedAt?: string
  messageCount: number
  status: 'active' | 'completed' | 'abandoned'
  source: 'widget' | 'webpage' | 'search'
  rating?: number
  feedback?: string
  messages: Message[]
}

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  metadata?: {
    ragSources?: string[]
    confidence?: number
  }
}

export default function ConversationLogs() {
  const [page, setPage] = useState(1)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [sourceFilter, setSourceFilter] = useState<string>('all')
  const [expandedConversations, setExpandedConversations] = useState<Set<string>>(new Set())
  const [dateRange, setDateRange] = useState({ from: '', to: '' })

  // Fetch conversations
  const { data: conversationsData, isLoading } = useQuery(
    ['conversations', page, searchTerm, statusFilter, sourceFilter, dateRange],
    () => conversationAPI.getLogs(page, 20).then(res => res.data),
    {
      keepPreviousData: true,
    }
  )

  const conversations = conversationsData?.conversations || []
  const totalPages = conversationsData?.totalPages || 1
  const totalConversations = conversationsData?.total || 0

  const handleExportLogs = async () => {
    try {
      const response = await conversationAPI.exportLogs()
      const blob = new Blob([response.data], { type: 'text/csv' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `conversation-logs-${new Date().toISOString().split('T')[0]}.csv`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      toast.success('Conversation logs exported successfully!')
    } catch (error) {
      toast.error('Failed to export conversation logs')
    }
  }

  const toggleConversationExpansion = (conversationId: string) => {
    const newExpanded = new Set(expandedConversations)
    if (newExpanded.has(conversationId)) {
      newExpanded.delete(conversationId)
    } else {
      newExpanded.add(conversationId)
    }
    setExpandedConversations(newExpanded)
  }

  const getStatusBadge = (status: Conversation['status']) => {
    const styles = {
      active: 'bg-green-100 text-green-800',
      completed: 'bg-blue-100 text-blue-800',
      abandoned: 'bg-red-100 text-red-800',
    }
    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${styles[status]}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    )
  }

  const getSourceIcon = (source: Conversation['source']) => {
    switch (source) {
      case 'widget':
        return <MessageSquare className="w-4 h-4" />
      case 'webpage':
        return <ExternalLink className="w-4 h-4" />
      case 'search':
        return <Search className="w-4 h-4" />
      default:
        return <MessageSquare className="w-4 h-4" />
    }
  }

  const formatDuration = (startedAt: string, endedAt?: string) => {
    const start = new Date(startedAt)
    const end = endedAt ? new Date(endedAt) : new Date()
    const duration = Math.floor((end.getTime() - start.getTime()) / 1000 / 60) // minutes
    
    if (duration < 1) return '< 1 min'
    if (duration < 60) return `${duration} min`
    return `${Math.floor(duration / 60)}h ${duration % 60}m`
  }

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
            <h2 className="text-xl font-semibold text-secondary-900 mb-2">Conversation Logs</h2>
            <p className="text-secondary-600">
              Track and analyze all conversations your ChatBot has handled. Use this data to improve responses and identify common questions.
            </p>
          </div>
          <button
            onClick={handleExportLogs}
            className="btn-primary flex items-center"
          >
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </button>
        </div>

        {/* Filters */}
        <div className="grid md:grid-cols-4 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-secondary-700 mb-2">Search</label>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-secondary-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search conversations..."
                className="input-field pl-10"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-secondary-700 mb-2">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-field"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="abandoned">Abandoned</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-secondary-700 mb-2">Source</label>
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="input-field"
            >
              <option value="all">All Sources</option>
              <option value="widget">Widget</option>
              <option value="webpage">Webpage</option>
              <option value="search">Search</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-secondary-700 mb-2">Date Range</label>
            <input
              type="date"
              value={dateRange.from}
              onChange={(e) => setDateRange(prev => ({ ...prev, from: e.target.value }))}
              className="input-field"
            />
          </div>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-4 gap-4 mb-6 p-4 bg-secondary-50 rounded-lg">
          <div className="text-center">
            <div className="text-2xl font-bold text-primary-600">{totalConversations}</div>
            <div className="text-sm text-secondary-600">Total Conversations</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">
              {conversations.filter(c => c.status === 'completed').length}
            </div>
            <div className="text-sm text-secondary-600">Completed</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-yellow-600">
              {conversations.filter(c => c.status === 'active').length}
            </div>
            <div className="text-sm text-secondary-600">Active</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-secondary-600">
              {Math.round(conversations.reduce((acc, c) => acc + c.messageCount, 0) / conversations.length) || 0}
            </div>
            <div className="text-sm text-secondary-600">Avg Messages</div>
          </div>
        </div>
      </div>

      {/* Conversations List */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-secondary-900">Recent Conversations</h3>
          <div className="text-sm text-secondary-600">
            Page {page} of {totalPages}
          </div>
        </div>

        {conversations.length === 0 ? (
          <div className="text-center py-12">
            <MessageSquare className="w-16 h-16 text-secondary-300 mx-auto mb-4" />
            <h4 className="text-lg font-medium text-secondary-900 mb-2">No conversations yet</h4>
            <p className="text-secondary-600">Conversations will appear here once visitors start chatting with your bot.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {conversations.map((conversation) => (
              <div key={conversation.id} className="border border-secondary-200 rounded-lg">
                <div
                  className="p-4 cursor-pointer hover:bg-secondary-50 transition-colors duration-200"
                  onClick={() => toggleConversationExpansion(conversation.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <button className="text-secondary-400 hover:text-secondary-600">
                        {expandedConversations.has(conversation.id) ? (
                          <ChevronDown className="w-5 h-5" />
                        ) : (
                          <ChevronRight className="w-5 h-5" />
                        )}
                      </button>

                      <div className="flex items-center space-x-2">
                        {getSourceIcon(conversation.source)}
                        <span className="text-sm text-secondary-600 capitalize">{conversation.source}</span>
                      </div>

                      <div>
                        <div className="font-medium text-secondary-900">
                          {conversation.userEmail || 'Anonymous User'}
                        </div>
                        <div className="text-sm text-secondary-600 flex items-center space-x-4">
                          <span className="flex items-center">
                            <Clock className="w-3 h-3 mr-1" />
                            {formatDuration(conversation.startedAt, conversation.endedAt)}
                          </span>
                          <span>{conversation.messageCount} messages</span>
                          <span>{new Date(conversation.startedAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      {conversation.rating && (
                        <div className="flex items-center">
                          <span className="text-sm text-secondary-600 mr-1">Rating:</span>
                          <div className="flex">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <span
                                key={star}
                                className={`text-sm ${
                                  star <= conversation.rating! ? 'text-yellow-400' : 'text-secondary-300'
                                }`}
                              >
                                ★
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {getStatusBadge(conversation.status)}
                    </div>
                  </div>
                </div>

                {/* Expanded Messages */}
                {expandedConversations.has(conversation.id) && (
                  <div className="border-t border-secondary-200 p-4 bg-secondary-50">
                    <div className="space-y-3 max-h-96 overflow-y-auto">
                      {conversation.messages.map((message) => (
                        <div
                          key={message.id}
                          className={`flex items-start space-x-3 ${
                            message.role === 'user' ? 'flex-row-reverse space-x-reverse' : ''
                          }`}
                        >
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
                            message.role === 'user' 
                              ? 'bg-primary-600 text-white' 
                              : 'bg-white border border-secondary-200'
                          }`}>
                            {message.role === 'user' ? (
                              <User className="w-3 h-3" />
                            ) : (
                              <Bot className="w-3 h-3 text-primary-600" />
                            )}
                          </div>
                          
                          <div className={`max-w-md px-3 py-2 rounded-lg text-sm ${
                            message.role === 'user'
                              ? 'bg-primary-600 text-white'
                              : 'bg-white border border-secondary-200'
                          }`}>
                            <p className="whitespace-pre-wrap">{message.content}</p>
                            <div className={`text-xs mt-1 ${
                              message.role === 'user' ? 'text-primary-100' : 'text-secondary-500'
                            }`}>
                              {new Date(message.timestamp).toLocaleTimeString()}
                              {message.metadata?.confidence && (
                                <span className="ml-2">
                                  Confidence: {Math.round(message.metadata.confidence * 100)}%
                                </span>
                              )}
                            </div>
                            {message.metadata?.ragSources && message.metadata.ragSources.length > 0 && (
                              <div className="mt-1 text-xs text-secondary-500">
                                Sources: {message.metadata.ragSources.join(', ')}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {conversation.feedback && (
                      <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                        <h5 className="text-sm font-medium text-yellow-800 mb-1">User Feedback:</h5>
                        <p className="text-sm text-yellow-700">{conversation.feedback}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-6 pt-6 border-t border-secondary-200">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
              className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            
            <div className="flex items-center space-x-2">
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const pageNum = i + 1
                return (
                  <button
                    key={pageNum}
                    onClick={() => setPage(pageNum)}
                    className={`px-3 py-2 text-sm rounded-lg ${
                      page === pageNum
                        ? 'bg-primary-600 text-white'
                        : 'text-secondary-600 hover:bg-secondary-100'
                    }`}
                  >
                    {pageNum}
                  </button>
                )
              })}
            </div>

            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
              className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  )
}