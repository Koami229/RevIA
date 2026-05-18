/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface SecurityAudit {
  timestamp: string;
  violations: string[];
  status: 'PASSED' | 'WARNING' | 'DENIED';
  score: number;
}

export interface Risk {
  category: string;
  impact: 'low' | 'medium' | 'high';
  description: string;
}

export interface Vulnerability {
  severity: 'low' | 'medium' | 'high';
  location: string;
  detail: string;
}

export interface AnalysisResult {
  risks?: Risk[];
  vulnerabilities?: Vulnerability[];
  summary: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  parts: { text: string }[];
}
