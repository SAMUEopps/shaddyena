// import mongoose from "mongoose";

// const MONGODB_URI = process.env.MONGODB_URI!;

// if (!MONGODB_URI) {
//   throw new Error("MONGODB_URI is not defined");
// }

// interface MongooseCache {
//   conn: typeof mongoose | null;
//   promise: Promise<typeof mongoose> | null;
// }

// declare global {
//   // eslint-disable-next-line no-var
//   var mongooseCache: MongooseCache | undefined;
// }

// const cached: MongooseCache = global.mongooseCache ?? { conn: null, promise: null };
// global.mongooseCache = cached;

// export async function connectDB() {
//   if (cached.conn) return cached.conn;

//   if (!cached.promise) {
//     cached.promise = mongoose.connect(MONGODB_URI, {
//       bufferCommands: false,
//       maxPoolSize: 10,
//     });
//   }

//   cached.conn = await cached.promise;
//   return cached.conn;
// }

// export async function withTransaction<T>(
//   fn: (session: mongoose.ClientSession) => Promise<T>
// ): Promise<T> {
//   const conn = await connectDB();
//   const session = await conn.startSession();
//   try {
//     let result: T;
//     await session.withTransaction(async () => {
//       result = await fn(session);
//     });
//     return result!;
//   } finally {
//     await session.endSession();
//   }
// }

// app/shd-pages/(dashboard)/chama/lib/finance/db.ts
import mongoose from "mongoose";
import { connectToDatabase } from "@/shd-lib/lib/mongodb";

export async function connectDB(): Promise<typeof mongoose> {
  return connectToDatabase();
}

export async function withTransaction<T>(
  fn: (session: mongoose.ClientSession) => Promise<T>
): Promise<T> {
  const conn = await connectToDatabase();
  const session = await conn.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}