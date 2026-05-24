export interface ConvertResult {
  ok: boolean;
  token?: string;
  error?: string;
  step?: string;
  warning?: string;
  route?: string;
}

export interface SlotEntry {
  id: string;
  cookies: string;
}

export interface SlotState {
  loading: boolean;
  result: ConvertResult | null;
  error: string | null;
}
