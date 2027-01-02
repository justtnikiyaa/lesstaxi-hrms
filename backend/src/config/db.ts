import mongoose from 'mongoose';

/**
 * Opens the Mongoose connection to MongoDB Atlas with hardened query defaults.
 * Throws if the initial connection fails so the server does not start without a database.
 */
export async function connectDB(uri: string): Promise<void> {
  mongoose.set('strictQuery', true);
  mongoose.set('debug', false);

  mongoose.connection.on('error', (err) => {
    console.error(
      'MongoDB connection error:',
      err instanceof Error ? err.message : 'Unknown error',
    );
  });
  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected');
  });

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  });
  console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}

export async function disconnectDB(): Promise<void> {
  await mongoose.connection.close();
}
