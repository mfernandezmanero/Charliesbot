# CharliBot Setup Guide

## Quick Start (Recommended)

### Option 1: Docker Compose (Easiest)

1. **Prerequisites**
   - Docker Desktop installed and running
   - OpenAI API key

2. **Setup**
   ```bash
   # Run the setup script
   ./run.sh
   ```
   
   This will:
   - Create `.env` file from template
   - Start all services with Docker
   - Display access URLs and demo credentials

3. **Configure OpenAI**
   - Edit `.env` file
   - Add your `OPENAI_API_KEY=your-key-here`
   - Restart: `docker-compose restart backend`

4. **Access Application**
   - Frontend: http://localhost:3000
   - Backend: http://localhost:8000
   - API Docs: http://localhost:8000/docs

### Option 2: Manual Development Setup

1. **Prerequisites**
   - Node.js 18+
   - Python 3.11+
   - PostgreSQL 15+
   - OpenAI API key

2. **Database Setup**
   ```bash
   # Start PostgreSQL with Docker
   docker run -d --name postgres \
     -e POSTGRES_DB=charlibot \
     -e POSTGRES_USER=postgres \
     -e POSTGRES_PASSWORD=password \
     -p 5432:5432 \
     postgres:15
   ```

3. **Backend Setup**
   ```bash
   # Install Python dependencies
   cd backend
   pip install -r requirements.txt
   
   # Set environment variables
   export DATABASE_URL="postgresql://postgres:password@localhost:5432/charlibot"
   export SECRET_KEY="your-secret-key"
   export OPENAI_API_KEY="your-openai-key"
   
   # Start backend
   uvicorn main:app --reload
   ```

4. **Frontend Setup**
   ```bash
   # Install Node dependencies
   npm install
   
   # Start frontend
   npm run dev
   ```

## Environment Configuration

### Required Variables
```bash
# .env file
DATABASE_URL=postgresql://postgres:password@localhost:5432/charlibot
SECRET_KEY=your-super-secret-key-change-this-in-production
OPENAI_API_KEY=your-openai-api-key-here
```

### Optional Variables
```bash
REDIS_URL=redis://localhost:6379
CORS_ORIGINS=http://localhost:3000,http://localhost:5173
LOG_LEVEL=INFO
MAX_FILE_SIZE=10485760
```

## Demo Data

### Demo User Account
- **Email**: demo@charlibot.ai
- **Password**: demo123

### Sample Documents
Upload these sample documents to test the RAG functionality:
1. Company FAQ PDF
2. Product documentation
3. Website content via URL crawling

## Troubleshooting

### Common Issues

1. **"OpenAI API key not found"**
   - Check `.env` file has `OPENAI_API_KEY`
   - Restart backend service

2. **Database connection error**
   - Ensure PostgreSQL is running
   - Check `DATABASE_URL` in `.env`

3. **Frontend won't load**
   - Check if backend is running on port 8000
   - Verify CORS settings

4. **Docker issues**
   - Ensure Docker Desktop is running
   - Try `docker-compose down && docker-compose up -d`

### Logs
```bash
# View all logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f backend
docker-compose logs -f frontend
```

### Reset Everything
```bash
# Stop and remove containers
docker-compose down -v

# Remove images (optional)
docker-compose down --rmi all

# Start fresh
./run.sh
```

## Development Workflow

### Making Changes

1. **Frontend Changes**
   - Edit files in `src/`
   - Hot reload is enabled
   - Changes appear immediately

2. **Backend Changes**
   - Edit files in `backend/`
   - FastAPI auto-reloads
   - API docs update automatically

### Database Changes

1. **Create Migration**
   ```bash
   cd backend
   alembic revision --autogenerate -m "Description"
   ```

2. **Apply Migration**
   ```bash
   alembic upgrade head
   ```

### Adding Dependencies

1. **Frontend**
   ```bash
   npm install package-name
   ```

2. **Backend**
   ```bash
   cd backend
   pip install package-name
   pip freeze > requirements.txt
   ```

## Production Deployment

### Security Checklist
- [ ] Change default `SECRET_KEY`
- [ ] Use strong database passwords
- [ ] Set up SSL/HTTPS
- [ ] Configure firewall rules
- [ ] Set up monitoring
- [ ] Configure backups

### Environment Setup
```bash
# Production environment variables
ENVIRONMENT=production
DATABASE_URL=postgresql://user:pass@prod-db:5432/charlibot
SECRET_KEY=very-secure-production-key
OPENAI_API_KEY=your-production-key
CORS_ORIGINS=https://yourdomain.com
```

### Docker Production
```bash
# Build production images
docker-compose -f docker-compose.prod.yml build

# Deploy
docker-compose -f docker-compose.prod.yml up -d
```

## Support

If you encounter issues:

1. Check this setup guide
2. Review the main README.md
3. Check Docker/service logs
4. Verify environment variables
5. Test with demo credentials

For additional help, please create an issue with:
- Error messages
- Environment details
- Steps to reproduce