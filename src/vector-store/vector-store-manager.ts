import { MemoryVectorStore } from "langchain/vectorstores/memory";
import { OpenAIEmbeddings } from "@langchain/openai";
import { Document } from "@langchain/core/documents";
import { RecursiveCharacterTextSplitter } from "langchain/text_splitter";

export interface DocumentData {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  createdAt: Date;
}

export class VectorStoreManager {
  private vectorStore!: MemoryVectorStore;
  private documents: DocumentData[] = [];

  async initialize(): Promise<void> {
    this.vectorStore = new MemoryVectorStore(
      new OpenAIEmbeddings({
        openAIApiKey: process.env.OPENAI_API_KEY,
      })
    );


  }



  async addDocument(document: DocumentData): Promise<void> {
    this.documents.push(document);

    const textSplitter = new RecursiveCharacterTextSplitter({
      chunkSize: 1000,
      chunkOverlap: 200,
    });

    const chunks = await textSplitter.splitText(document.content);
    const documents = chunks.map(
      (chunk, index) =>
        new Document({
          pageContent: chunk,
          metadata: {
            id: document.id,
            title: document.title,
            category: document.category,
            tags: document.tags,
            chunkIndex: index,
            totalChunks: chunks.length,
            createdAt: document.createdAt.toISOString(),
          },
        })
    );

    await this.vectorStore.addDocuments(documents);
    console.log(`✅ Document "${document.title}" added to vector store`);
  }

  async searchDocuments(
    query: string,
    limit: number = 5,
    category?: string
  ): Promise<Document[]> {
    try {
      let results = await this.vectorStore.similaritySearch(query, limit * 2);

      // Filter by category if specified
      if (category) {
        results = results.filter(
          (doc: any) => doc.metadata.category === category
        );
      }

      return results.slice(0, limit);
    } catch (error) {
      console.error("Error searching documents:", error);
      return [];
    }
  }

  async searchByTags(tags: string[], limit: number = 5): Promise<Document[]> {
    try {
      // Get all documents and filter by tags
      const allDocs = await this.vectorStore.similaritySearch("", 1000);
      const filteredDocs = allDocs.filter((doc: any) => {
        const docTags = doc.metadata.tags || [];
        return tags.some((tag) => docTags.includes(tag));
      });

      return filteredDocs.slice(0, limit);
    } catch (error) {
      console.error("Error searching by tags:", error);
      return [];
    }
  }

  async getDocumentById(id: string): Promise<DocumentData | null> {
    return this.documents.find((doc) => doc.id === id) || null;
  }

  async getDocumentsByCategory(category: string): Promise<DocumentData[]> {
    return this.documents.filter((doc) => doc.category === category);
  }

  async getAllDocuments(): Promise<DocumentData[]> {
    return [...this.documents];
  }

  async getVectorStoreStats(): Promise<{
    totalDocuments: number;
    totalChunks: number;
    categories: string[];
    tags: string[];
  }> {
    const categories = [...new Set(this.documents.map((doc) => doc.category))];
    const allTags = this.documents.flatMap((doc) => doc.tags);
    const uniqueTags = [...new Set(allTags)];

    // Count total chunks
    let totalChunks = 0;
    for (const doc of this.documents) {
      const textSplitter = new RecursiveCharacterTextSplitter({
        chunkSize: 1000,
        chunkOverlap: 200,
      });
      const chunks = await textSplitter.splitText(doc.content);
      totalChunks += chunks.length;
    }

    return {
      totalDocuments: this.documents.length,
      totalChunks,
      categories,
      tags: uniqueTags,
    };
  }


}
