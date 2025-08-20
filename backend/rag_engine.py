import os
import chromadb
from chromadb.config import Settings
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain.embeddings import OpenAIEmbeddings
from langchain.vectorstores import Chroma
from langchain.llms import OpenAI
from langchain.chat_models import ChatOpenAI
from langchain.chains import ConversationalRetrievalChain
from langchain.memory import ConversationBufferMemory
from langchain.schema import Document as LangchainDocument
from typing import List, Dict, Any, Optional
import uuid
from dotenv import load_dotenv

load_dotenv()

class RAGEngine:
    def __init__(self):
        self.openai_api_key = os.getenv("OPENAI_API_KEY")
        if not self.openai_api_key:
            raise ValueError("OPENAI_API_KEY environment variable is required")
        
        # Initialize embeddings
        self.embeddings = OpenAIEmbeddings(
            openai_api_key=self.openai_api_key,
            model="text-embedding-ada-002"
        )
        
        # Initialize ChromaDB
        self.chroma_client = chromadb.PersistentClient(
            path="./chroma_db",
            settings=Settings(
                anonymized_telemetry=False,
                allow_reset=True
            )
        )
        
        # Initialize text splitter
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=1000,
            chunk_overlap=200,
            length_function=len,
        )
        
        # Initialize LLM
        self.llm = ChatOpenAI(
            openai_api_key=self.openai_api_key,
            model_name="gpt-3.5-turbo",
            temperature=0.7
        )
    
    def get_or_create_collection(self, user_id: str):
        """Get or create a collection for a specific user"""
        collection_name = f"user_{user_id}"
        try:
            collection = self.chroma_client.get_collection(collection_name)
        except:
            collection = self.chroma_client.create_collection(
                name=collection_name,
                embedding_function=None  # We'll handle embeddings manually
            )
        return collection
    
    def add_document(self, user_id: str, document_id: str, content: str, metadata: Dict[str, Any] = None):
        """Add a document to the user's vector database"""
        if not content.strip():
            return []
        
        # Split document into chunks
        chunks = self.text_splitter.split_text(content)
        
        # Get user's collection
        collection = self.get_or_create_collection(user_id)
        
        chunk_ids = []
        for i, chunk in enumerate(chunks):
            if not chunk.strip():
                continue
                
            chunk_id = f"{document_id}_chunk_{i}"
            chunk_ids.append(chunk_id)
            
            # Generate embedding
            embedding = self.embeddings.embed_query(chunk)
            
            # Prepare metadata
            chunk_metadata = {
                "document_id": document_id,
                "chunk_index": i,
                "user_id": user_id,
                **(metadata or {})
            }
            
            # Add to ChromaDB
            collection.add(
                embeddings=[embedding],
                documents=[chunk],
                metadatas=[chunk_metadata],
                ids=[chunk_id]
            )
        
        return chunk_ids
    
    def remove_document(self, user_id: str, document_id: str):
        """Remove all chunks of a document from the vector database"""
        collection = self.get_or_create_collection(user_id)
        
        # Get all chunks for this document
        results = collection.get(
            where={"document_id": document_id}
        )
        
        if results['ids']:
            collection.delete(ids=results['ids'])
    
    def search_similar(self, user_id: str, query: str, k: int = 5, similarity_threshold: float = 0.7):
        """Search for similar chunks in the user's vector database"""
        collection = self.get_or_create_collection(user_id)
        
        # Generate query embedding
        query_embedding = self.embeddings.embed_query(query)
        
        # Search in ChromaDB
        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=k,
            include=["documents", "metadatas", "distances"]
        )
        
        # Filter by similarity threshold
        filtered_results = []
        if results['distances'] and results['documents'] and results['metadatas']:
            for distance, document, metadata in zip(
                results['distances'][0], 
                results['documents'][0], 
                results['metadatas'][0]
            ):
                # Convert distance to similarity (ChromaDB uses cosine distance)
                similarity = 1 - distance
                if similarity >= similarity_threshold:
                    filtered_results.append({
                        "content": document,
                        "metadata": metadata,
                        "similarity": similarity
                    })
        
        return filtered_results
    
    def generate_response(
        self,
        user_id: str,
        query: str,
        conversation_history: List[Dict[str, str]] = None,
        settings: Dict[str, Any] = None
    ):
        """Generate a response using RAG"""
        settings = settings or {}
        
        # Update LLM settings
        self.llm.temperature = settings.get("temperature", 0.7)
        self.llm.max_tokens = settings.get("max_tokens", 1000)
        
        # Search for relevant context if RAG is enabled
        context_chunks = []
        if settings.get("enable_rag", True):
            similar_chunks = self.search_similar(
                user_id=user_id,
                query=query,
                k=settings.get("rag_max_results", 5),
                similarity_threshold=settings.get("rag_similarity_threshold", 0.7)
            )
            context_chunks = similar_chunks
        
        # Prepare system prompt
        system_prompt = settings.get("system_prompt", """
You are CharliBot, a helpful AI assistant. You provide accurate, concise, and friendly responses based on the knowledge you have been trained on.

When answering questions:
- Be helpful and informative
- Stay on topic and relevant
- If you're unsure about something, acknowledge it
- Use the provided context from documents when available
- Maintain a professional yet friendly tone
        """).strip()
        
        # Prepare context from retrieved chunks
        context_text = ""
        sources = []
        if context_chunks:
            context_text = "\n\nRelevant information from your knowledge base:\n"
            for chunk in context_chunks:
                context_text += f"- {chunk['content']}\n"
                if 'name' in chunk['metadata']:
                    sources.append(chunk['metadata']['name'])
        
        # Create the full prompt
        full_prompt = f"{system_prompt}\n\n{context_text}\n\nUser question: {query}\n\nResponse:"
        
        # Generate response
        try:
            response = self.llm.predict(full_prompt)
            
            return {
                "message": response.strip(),
                "sources": list(set(sources)),
                "confidence": min(1.0, len(context_chunks) * 0.2) if context_chunks else 0.5,
                "context_used": len(context_chunks) > 0
            }
        except Exception as e:
            return {
                "message": "I apologize, but I'm having trouble generating a response right now. Please try again later.",
                "sources": [],
                "confidence": 0.0,
                "context_used": False,
                "error": str(e)
            }
    
    def get_collection_stats(self, user_id: str):
        """Get statistics about the user's vector database"""
        try:
            collection = self.get_or_create_collection(user_id)
            count = collection.count()
            
            # Get unique documents
            results = collection.get(include=["metadatas"])
            unique_docs = set()
            if results['metadatas']:
                for metadata in results['metadatas']:
                    if 'document_id' in metadata:
                        unique_docs.add(metadata['document_id'])
            
            return {
                "total_chunks": count,
                "unique_documents": len(unique_docs),
                "collection_name": f"user_{user_id}"
            }
        except Exception as e:
            return {
                "total_chunks": 0,
                "unique_documents": 0,
                "collection_name": f"user_{user_id}",
                "error": str(e)
            }

# Global RAG engine instance
rag_engine = RAGEngine()