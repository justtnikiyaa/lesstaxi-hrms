import { Schema, model } from 'mongoose';

/**
 * Stores named, auto-incrementing sequences (e.g. "employeeId").
 * Using an atomic $inc avoids duplicate IDs when two employees are created at the same time,
 * which would happen with a countDocuments()-based approach.
 */
export interface ICounter {
  _id: string;
  seq: number;
}

const counterSchema = new Schema<ICounter>(
  {
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 },
  },
  { versionKey: false },
);

export const Counter = model<ICounter>('Counter', counterSchema);

export async function getNextSequence(name: string): Promise<number> {
  const counter = await Counter.findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { returnDocument: 'after', upsert: true },
  );
  if (!counter) {
    throw new Error(`Failed to generate next sequence for "${name}"`);
  }
  return counter.seq;
}
