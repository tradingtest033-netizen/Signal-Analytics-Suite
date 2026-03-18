import { useMemo } from "react";

export type SignalType = "EVEN" | "ODD" | "NEUTRAL";
export type StrengthLevel = "strong" | "moderate" | "weak" | "none";

export interface DigitFrequency {
  digit: number;
  count: number;
  pct: number;
  isEven: boolean;
}

export interface DigitSignal {
  signal: SignalType;
  confidence: number;
  strength: StrengthLevel;
  evenPct: number;
  oddPct: number;
  evenCount: number;
  oddCount: number;
  digitFreq: DigitFrequency[];
  sampleSize: number;
  recommendation: string;
  hotDigit: number | null;
  coldDigit: number | null;
  fusionReady: boolean;
}

export function useDigitSignal(history: number[], fusionThreshold = 65): DigitSignal {
  return useMemo(() => {
    const WINDOW = 50;
    const recent = history.slice(-WINDOW);
    const N = recent.length;

    if (N < 5) {
      return {
        signal: "NEUTRAL",
        confidence: 0,
        strength: "none",
        evenPct: 50,
        oddPct: 50,
        evenCount: 0,
        oddCount: 0,
        digitFreq: Array.from({ length: 10 }, (_, i) => ({ digit: i, count: 0, pct: 0, isEven: i % 2 === 0 })),
        sampleSize: N,
        recommendation: "Collecting data...",
        hotDigit: null,
        coldDigit: null,
        fusionReady: false,
      };
    }

    const freq = new Array(10).fill(0);
    let evenCount = 0;
    let oddCount = 0;

    for (const d of recent) {
      freq[d]++;
      if (d % 2 === 0) evenCount++;
      else oddCount++;
    }

    const evenPct = (evenCount / N) * 100;
    const oddPct = (oddCount / N) * 100;

    // Confidence: how far from 50/50 split, scaled 0–100
    // At 60/40 → 20%, at 70/30 → 40%, at 80/20 → 60%, at 90/10 → 80%, at 100/0 → 100%
    const rawConfidence = Math.abs(evenPct - 50) * 2;
    const confidence = Math.round(rawConfidence);

    let signal: SignalType = "NEUTRAL";
    if (confidence >= 25) {
      signal = evenPct > 50 ? "EVEN" : "ODD";
    }

    let strength: StrengthLevel = "none";
    if (confidence >= 60) strength = "strong";
    else if (confidence >= 40) strength = "moderate";
    else if (confidence >= 25) strength = "weak";

    const digitFreq: DigitFrequency[] = freq.map((count, digit) => ({
      digit,
      count,
      pct: (count / N) * 100,
      isEven: digit % 2 === 0,
    }));

    const maxFreq = Math.max(...freq);
    const minFreq = Math.min(...freq);
    const hotDigit = freq.indexOf(maxFreq);
    const coldDigit = freq.indexOf(minFreq);

    let recommendation = "HOLD — market balanced";
    if (strength === "strong") {
      recommendation = `STRONG BUY ${signal} — ${confidence}% confidence (${signal === "EVEN" ? evenPct.toFixed(0) : oddPct.toFixed(0)}% of last ${N} ticks)`;
    } else if (strength === "moderate") {
      recommendation = `BUY ${signal} — ${confidence}% confidence`;
    } else if (strength === "weak") {
      recommendation = `WATCH ${signal} — signal forming (${confidence}% confidence)`;
    }

    const fusionReady = confidence >= fusionThreshold;

    return {
      signal,
      confidence,
      strength,
      evenPct,
      oddPct,
      evenCount,
      oddCount,
      digitFreq,
      sampleSize: N,
      recommendation,
      hotDigit,
      coldDigit,
      fusionReady,
    };
  }, [history, history.length, fusionThreshold]);
}
