import { Schema, Types, model } from 'mongoose';

export interface ISession {
  _id: Types.ObjectId;
  checkIn: Date;
  checkOut: Date | null; // null while the session is still active
}

export interface IAttendance {
  userId: Types.ObjectId;
  /** Calendar day in "YYYY-MM-DD" (company timezone). One document per user per day. */
  date: string;
  sessions: Types.DocumentArray<ISession>;
  createdAt: Date;
  updatedAt: Date;
}

const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const sessionSchema = new Schema<ISession>({
  checkIn: { type: Date, required: [true, 'Check-in time is required'] },
  checkOut: { type: Date, default: null },
});

sessionSchema.pre('validate', function () {
  if (this.checkOut && this.checkIn && this.checkOut.getTime() <= this.checkIn.getTime()) {
    this.invalidate('checkOut', 'Check-out time must be after check-in time', this.checkOut);
  }
});

const attendanceSchema = new Schema<IAttendance>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date: {
      type: String,
      required: [true, 'Date is required'],
      match: [DATE_KEY_REGEX, 'Date must be in YYYY-MM-DD format'],
    },
    sessions: { type: [sessionSchema], default: [] },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.__v;
        return ret;
      },
    },
  },
);

// One attendance document per employee per day; also serves "my history" and monthly report
// queries ({ userId, date: { $gte: '2027-01-01', $lte: '2027-01-31' } }).
attendanceSchema.index({ userId: 1, date: 1 }, { unique: true });

export const Attendance = model<IAttendance>('Attendance', attendanceSchema);
