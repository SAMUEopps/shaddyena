import mongoose from "mongoose";

const IdempotencyKeySchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, required: true },
  key: { type: String, required: true },
  scope: { type: String, required: true }, // e.g. "mpesa_c2b"
  processedAt: { type: Date, default: Date.now },
  resultRef: { type: mongoose.Schema.Types.ObjectId },
  resultType: { type: String },
});

IdempotencyKeySchema.index({ organizationId: 1, key: 1, scope: 1 }, { unique: true });
IdempotencyKeySchema.index({ processedAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });

export const IdempotencyKey =
  mongoose.models.IdempotencyKey ||
  mongoose.model("IdempotencyKey", IdempotencyKeySchema);

export async function checkIdempotency(
  organizationId: string,
  key: string,
  scope: string,
  session?: mongoose.ClientSession
): Promise<{ exists: boolean; resultRef?: string; resultType?: string }> {
  const existing = await IdempotencyKey.findOne({
    organizationId,
    key,
    scope,
  }).session(session ?? null);

  if (existing) {
    return {
      exists: true,
      resultRef: existing.resultRef?.toString(),
      resultType: existing.resultType,
    };
  }
  return { exists: false };
}

export async function recordIdempotency(
  organizationId: string,
  key: string,
  scope: string,
  resultRef: string,
  resultType: string,
  session?: mongoose.ClientSession
) {
  await IdempotencyKey.create(
    [
      {
        organizationId,
        key,
        scope,
        resultRef,
        resultType,
      },
    ],
    { session }
  );
}