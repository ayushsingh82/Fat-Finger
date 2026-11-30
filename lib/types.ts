export type Miner = { id: string; name: string; costUsd: number; rank?: number; score?: number };

/** One crowd-sourced shelf price (Open Prices). */
export type PriceRecord = {
  id: number; productCode: string; productName?: string; price: number; currency: string;
  date: string; store?: string; storeId?: number; country?: string;
};

export type Candidate = {
  id: string; productCode: string; productName?: string; store?: string;
  listedPrice: number; refPrice: number; discountPct: number; currency: string;
  sampleSize: number; seenOn: string; foundAt: string;
};

export type MinerAnswer = {
  minerId: string; minerName?: string; intent: string; ok: boolean;
  price?: number; inStock?: boolean; costUsd: number; receiptHash?: string;
  durationMs: number; error?: string;
};

export type Quorum = {
  asked: number; valid: number; agreeing: number; agreedValue?: number;
};

export type Verification = {
  candidateId: string; priceAnswers: MinerAnswer[]; stockAnswers: MinerAnswer[];
  price: Quorum; stock: { asked: number; valid: number; yes: number; no: number };
  totalCostUsd: number;
};

export type Verdict = 'BUY_SIMULATED' | 'NEEDS_REVIEW' | 'SKIP';
export type Decision = {
  candidateId: string; verdict: Verdict; reasons: string[]; verification: Verification;
  simulatedOrderId?: string; decidedAt: string;
};

export type LedgerEntry = {
  ts: string; candidateId: string; minerId: string; intent: string; costUsd: number; receiptHash?: string;
};
