import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { 
  Upload, 
  Link as LinkIcon, 
  FileText, 
  Globe, 
  Trash2, 
  CheckCircle, 
  Clock, 
  AlertCircle,
  Download
} from 'lucide-react'
import { dataSourceAPI } from '../services/api'
import toast from 'react-hot-toast'

interface Document {
  id: string
  name: string
  type: 'pdf' | 'url'
  status: 'pending' | 'processing' | 'completed' | 'error'
  url?: string
  size?: number
  pages?: number
  createdAt: string
  processedAt?: string
  error?: string
}

export default function DataSource() {
  const [urlInput, setUrlInput] = useState('')
  const [isAddingUrl, setIsAddingUrl] = useState(false)
  const queryClient = useQueryClient()

  // Fetch documents
  const { data: documents = [], isLoading } = useQuery<Document[]>(
    'documents',
    () => dataSourceAPI.getDocuments().then(res => res.data),
    {
      refetchInterval: 5000, // Refresh every 5 seconds to check processing status
    }
  )

  // Upload PDF mutation
  const uploadPDFMutation = useMutation(dataSourceAPI.uploadPDF, {
    onSuccess: () => {
      queryClient.invalidateQueries('documents')
      toast.success('PDF uploaded successfully!')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to upload PDF')
    },
  })

  // Crawl URL mutation
  const crawlURLMutation = useMutation(dataSourceAPI.crawlURL, {
    onSuccess: () => {
      queryClient.invalidateQueries('documents')
      setUrlInput('')
      setIsAddingUrl(false)
      toast.success('URL added for crawling!')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to crawl URL')
    },
  })

  // Delete document mutation
  const deleteDocumentMutation = useMutation(dataSourceAPI.deleteDocument, {
    onSuccess: () => {
      queryClient.invalidateQueries('documents')
      toast.success('Document deleted successfully!')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete document')
    },
  })

  // Process document mutation
  const processDocumentMutation = useMutation(dataSourceAPI.processDocument, {
    onSuccess: () => {
      queryClient.invalidateQueries('documents')
      toast.success('Document processing started!')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to process document')
    },
  })

  // Dropzone for PDF uploads
  const onDrop = useCallback((acceptedFiles: File[]) => {
    acceptedFiles.forEach((file) => {
      uploadPDFMutation.mutate(file)
    })
  }, [uploadPDFMutation])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf']
    },
    multiple: true,
  })

  const handleAddUrl = () => {
    if (!urlInput.trim()) return
    
    try {
      new URL(urlInput) // Validate URL
      crawlURLMutation.mutate(urlInput)
    } catch {
      toast.error('Please enter a valid URL')
    }
  }

  const getStatusIcon = (status: Document['status']) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-500" />
      case 'processing':
        return <Clock className="w-5 h-5 text-yellow-500 animate-spin" />
      case 'error':
        return <AlertCircle className="w-5 h-5 text-red-500" />
      default:
        return <Clock className="w-5 h-5 text-secondary-400" />
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="card">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h2 className="text-xl font-semibold text-secondary-900 mb-2">Data Source Management</h2>
            <p className="text-secondary-600">
              Upload PDF documents and add website URLs to train your ChatBot. 
              CharliBot will process this content to provide accurate responses to your visitors.
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* PDF Upload */}
          <div>
            <h3 className="font-medium text-secondary-900 mb-3 flex items-center">
              <FileText className="w-5 h-5 mr-2" />
              Upload PDF Documents
            </h3>
            
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors duration-200 ${
                isDragActive
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-secondary-300 hover:border-primary-400 hover:bg-primary-50'
              }`}
            >
              <input {...getInputProps()} />
              <Upload className="w-12 h-12 text-secondary-400 mx-auto mb-4" />
              
              {isDragActive ? (
                <p className="text-primary-600 font-medium">Drop the PDF files here...</p>
              ) : (
                <div>
                  <p className="text-secondary-700 font-medium mb-2">
                    Drag & drop PDF files here, or click to select
                  </p>
                  <p className="text-sm text-secondary-500">
                    Supports multiple PDF files
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* URL Crawling */}
          <div>
            <h3 className="font-medium text-secondary-900 mb-3 flex items-center">
              <Globe className="w-5 h-5 mr-2" />
              Website URL Crawling
            </h3>
            
            <div className="space-y-4">
              <div className="flex space-x-3">
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://example.com"
                  className="input-field flex-1"
                  onKeyPress={(e) => e.key === 'Enter' && handleAddUrl()}
                />
                <button
                  onClick={handleAddUrl}
                  disabled={crawlURLMutation.isLoading || !urlInput.trim()}
                  className="btn-primary px-6 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                >
                  {crawlURLMutation.isLoading ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  ) : (
                    <LinkIcon className="w-4 h-4 mr-2" />
                  )}
                  Add URL
                </button>
              </div>
              
              <div className="text-sm text-secondary-600 bg-secondary-50 p-3 rounded-lg">
                <p className="font-medium mb-1">Pro Tip:</p>
                <p>Consider creating an FAQ document with answers only and upload it as a PDF. 
                CharliBot just needs the answers - not the questions!</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Documents List */}
      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-secondary-900">Processed Documents</h3>
          <div className="text-sm text-secondary-600">
            {documents.length} document{documents.length !== 1 ? 's' : ''} total
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
          </div>
        ) : documents.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="w-16 h-16 text-secondary-300 mx-auto mb-4" />
            <h4 className="text-lg font-medium text-secondary-900 mb-2">No documents yet</h4>
            <p className="text-secondary-600">Upload your first PDF or add a website URL to get started.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between p-4 border border-secondary-200 rounded-lg hover:bg-secondary-50 transition-colors duration-200"
              >
                <div className="flex items-center space-x-4 flex-1">
                  <div className="flex-shrink-0">
                    {doc.type === 'pdf' ? (
                      <FileText className="w-8 h-8 text-red-500" />
                    ) : (
                      <Globe className="w-8 h-8 text-blue-500" />
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <h4 className="font-medium text-secondary-900 truncate">{doc.name}</h4>
                      {getStatusIcon(doc.status)}
                    </div>
                    
                    <div className="flex items-center space-x-4 mt-1 text-sm text-secondary-600">
                      <span className="capitalize">{doc.status}</span>
                      {doc.size && <span>{formatFileSize(doc.size)}</span>}
                      {doc.pages && <span>{doc.pages} pages</span>}
                      <span>{new Date(doc.createdAt).toLocaleDateString()}</span>
                    </div>
                    
                    {doc.error && (
                      <p className="text-sm text-red-600 mt-1">{doc.error}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  {doc.status === 'pending' && (
                    <button
                      onClick={() => processDocumentMutation.mutate(doc.id)}
                      disabled={processDocumentMutation.isLoading}
                      className="btn-secondary text-sm px-3 py-1"
                    >
                      Process
                    </button>
                  )}
                  
                  <button
                    onClick={() => deleteDocumentMutation.mutate(doc.id)}
                    disabled={deleteDocumentMutation.isLoading}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors duration-200"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}