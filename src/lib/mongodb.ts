import { MongoClient, Db, Document } from 'mongodb';

const uri = process.env.MONGODB_URI;

if (!uri) {
  // In serverless/static building, process.env.MONGODB_URI might not be loaded yet,
  // but we shouldn't crash the server start if it's loaded dynamically,
  // though we do need it during database operations. We will throw or warning here
  // and check before database operations.
  console.warn('Warning: MONGODB_URI is not defined in environment variables.');
}

let client: MongoClient;
let clientPromise: Promise<MongoClient> | null = null;

if (uri) {
  if (process.env.NODE_ENV === 'development') {
    let globalWithMongo = global as typeof globalThis & {
      _mongoClientPromise?: Promise<MongoClient>;
    };

    if (!globalWithMongo._mongoClientPromise) {
      client = new MongoClient(uri);
      globalWithMongo._mongoClientPromise = client.connect();
    }
    clientPromise = globalWithMongo._mongoClientPromise;
  } else {
    client = new MongoClient(uri);
    clientPromise = client.connect();
  }
}

export async function connectToDatabase(): Promise<{ client: MongoClient; db: Db }> {
  const mongoUri = process.env.MONGODB_URI || uri;
  if (!mongoUri) {
    throw new Error('MONGODB_URI is not defined in environment variables.');
  }

  if (!clientPromise) {
    client = new MongoClient(mongoUri);
    clientPromise = client.connect();
  }

  const connectedClient = await clientPromise;
  const db = connectedClient.db();
  return { client: connectedClient, db };
}

export async function getCollection<T extends Document = any>(collectionName: string) {
  const { db } = await connectToDatabase();
  return db.collection<T>(collectionName);
}
