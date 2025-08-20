# CharliBot - Modern RAG Chatbot Platform

A comprehensive, modern chatbot platform with Retrieval Augmented Generation (RAG) capabilities. Built with React, TypeScript, FastAPI, and LangChain.

## 🚀 Features

### 📊 Data Source Management
- **PDF Document Processing**: Upload and process PDF documents for training
- **Website URL Crawling**: Crawl and extract content from web pages
- **Real-time Processing**: Background processing with status tracking
- **Content Extraction**: Advanced text extraction and chunking

### 🎨 Appearance Customization
- **Bot Branding**: Customize bot name, colors, and styling
- **Avatar Upload**: Custom bot avatars with image upload
- **Chat Bubble Styles**: Multiple chat interface styles (modern, classic, minimal)
- **Live Preview**: Real-time preview of customizations
- **Reset Options**: Easy reset to default settings

### 🎮 Playground & Testing
- **Interactive Testing**: Test bot responses in real-time
- **RAG Configuration**: Adjust similarity thresholds and result counts
- **AI Settings**: Control temperature, max tokens, and system prompts
- **Conversation History**: Maintain context during testing sessions

### 📈 Conversation Analytics
- **Detailed Logs**: Track all bot conversations with users
- **CSV Export**: Export conversation data for analysis
- **Performance Metrics**: Response times, user satisfaction ratings
- **Source Tracking**: Monitor which integration sources are most active

### 🔗 Multiple Integration Options
- **Chat Widget**: Floating chat widget for websites
- **Dedicated Page**: Full-page chat interface
- **Search Function**: Semantic search powered by your documents
- **Custom Styling**: CSS customization options
- **Domain Security**: Whitelist allowed domains

### 👤 User Profile Management
- **Account Settings**: Manage profile information and preferences
- **Password Security**: Secure password management
- **Subscription Management**: Track usage and billing
- **Notification Preferences**: Customize alert settings

## 🛠 Technology Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for fast development and building
- **Tailwind CSS** for modern styling
- **React Query** for state management and API caching
- **React Hook Form** for form handling
- **Framer Motion** for animations
- **Lucide React** for icons

### Backend
- **FastAPI** for high-performance API
- **SQLAlchemy** with PostgreSQL for data persistence
- **LangChain** for RAG implementation
- **ChromaDB** for vector storage
- **OpenAI** for embeddings and chat completions
- **JWT Authentication** for security
- **Background Tasks** for document processing

### Infrastructure
- **PostgreSQL** for relational data
- **ChromaDB** for vector embeddings
- **Redis** for caching (optional)
- **Docker** for containerization

## 🚦 Getting Started

### Prerequisites
- Node.js 18+ 
- Python 3.11+
- PostgreSQL 15+
- OpenAI API Key

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd charlibot-rag
   ```

2. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

3. **Install dependencies**
   ```bash
   # Frontend
   npm install
   
   # Backend
   cd backend
   pip install -r requirements.txt
   ```

4. **Set up the database**
   ```bash
   # Start PostgreSQL (or use Docker Compose)
   docker-compose up postgres -d
   ```

5. **Start the development servers**
   ```bash
   # Backend (from backend directory)
   uvicorn main:app --reload
   
   # Frontend (from root directory)
   npm run dev
   ```

### Using Docker Compose

For the easiest setup, use Docker Compose:

```bash
# Copy environment file
cp .env.example .env
# Add your OpenAI API key to .env

# Start all services
docker-compose up -d

# View logs
docker-compose logs -f
```

Access the application at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Documentation: http://localhost:8000/docs

## 📖 Usage Guide

### 1. Initial Setup
- Create an account or use demo credentials (demo@charlibot.ai / demo123)
- Navigate through the sidebar to explore features

### 2. Add Knowledge Sources
- **Data Source** → Upload PDFs or add website URLs
- Wait for processing to complete
- Monitor status in the documents list

### 3. Customize Appearance
- **Appearance** → Adjust bot name, colors, and styling
- Upload custom avatar if desired
- Use live preview to see changes

### 4. Test Your Bot
- **Playground** → Test responses with different settings
- Adjust RAG parameters for optimal performance
- Fine-tune system prompts

### 5. Deploy Integration
- **Integration** → Choose widget, webpage, or search
- Copy the generated code
- Paste into your website

### 6. Monitor Performance
- **Conversation Logs** → Review bot interactions
- Export data for analysis
- Identify areas for improvement

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:password@localhost:5432/charlibot` |
| `SECRET_KEY` | JWT signing key | `your-super-secret-key` |
| `OPENAI_API_KEY` | OpenAI API key for embeddings/chat | Required |
| `REDIS_URL` | Redis connection string | `redis://localhost:6379` |
| `CORS_ORIGINS` | Allowed CORS origins | `http://localhost:3000,http://localhost:5173` |

### RAG Configuration

The RAG engine can be configured per user:
- **Temperature**: Controls response creativity (0.0-1.0)
- **Max Tokens**: Maximum response length (1-4000)
- **Similarity Threshold**: Minimum similarity for retrieved chunks (0.0-1.0)
- **Max Results**: Maximum chunks to retrieve (1-20)

## 🔒 Security Features

- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: Bcrypt for secure password storage
- **Domain Whitelisting**: Control where widgets can be embedded
- **File Validation**: Secure file upload handling
- **SQL Injection Protection**: Parameterized queries
- **CORS Configuration**: Controlled cross-origin requests

## 📊 API Documentation

The API is fully documented with OpenAPI/Swagger:
- Visit `/docs` for interactive documentation
- Visit `/redoc` for alternative documentation format

### Key Endpoints

- `POST /api/auth/login` - User authentication
- `POST /api/data-source/pdf` - Upload PDF documents
- `POST /api/playground/chat` - Chat with the bot
- `GET /api/conversations` - Retrieve conversation logs
- `GET /api/integration/widget` - Get widget integration code

## 🧪 Testing

### Frontend Testing
```bash
npm run test
```

### Backend Testing
```bash
cd backend
pytest
```

## 🚀 Deployment

### Production Checklist
- [ ] Set strong `SECRET_KEY`
- [ ] Configure production database
- [ ] Set up SSL/HTTPS
- [ ] Configure CORS for production domains
- [ ] Set up monitoring and logging
- [ ] Configure backup strategy
- [ ] Set resource limits

### Docker Production
```bash
# Build production images
docker-compose -f docker-compose.prod.yml build

# Deploy
docker-compose -f docker-compose.prod.yml up -d
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

- **Documentation**: Check this README and API docs
- **Issues**: Create GitHub issues for bugs/features
- **Discussions**: Use GitHub Discussions for questions

## 🔮 Roadmap

- [ ] Multi-language support
- [ ] Advanced analytics dashboard
- [ ] Webhook integrations
- [ ] Custom model support
- [ ] Mobile app
- [ ] Enterprise features
- [ ] API rate limiting
- [ ] Advanced user management

---

Built with ❤️ using modern web technologies for the next generation of AI-powered customer support.