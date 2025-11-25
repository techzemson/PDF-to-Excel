export enum AppState {
  IDLE = 'IDLE',
  UPLOADING = 'UPLOADING',
  ANALYZING = 'ANALYZING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}

export interface ExtractedTable {
  id: string;
  title: string;
  headers: string[];
  rows: Record<string, string | number>[];
  summary?: string;
}

export interface AnalysisResult {
  tables: ExtractedTable[];
  overallSummary: string;
}

export interface ChartDataPoint {
  name: string;
  value: number;
}
