export type ApiResponse = {
  run_id: string;
  generated_at: string;
  portfolio: {
    as_of_date: string;
    total_positions: number;
    commodities: number;
    regions: number;
    high_priority_positions: number;
    positions: Array<{
      position_id: string;
      commodity: string;
      contract: string;
      geography: string;
      hub_code: string;
      direction: "LONG" | "SHORT";
      quantity: number;
      unit: string;
      exposure_rank: number;
    }>;
  };
  watchlist: Array<{
    rank: number;
    commodity: string;
    contract: string;
    geography: string;
    hub_code: string;
    net_direction: "LONG" | "SHORT" | "NEUTRAL";
    total_exposure_units: string;
  }>;
  intelligence_feed: Array<{
    event_id: string;
    headline: string;
    commodity: string;
    region: string;
    direction: "up" | "down" | "flat";
    confidence: number;
    source: string;
    source_url: string;
    review_required: boolean;
  }>;
  accepted_sources: Array<{
    article_id: string;
    headline: string;
    source: string;
    source_url: string;
    tier: string;
    confidence: number;
    reason: string;
  }>;
  rejected_sources: Array<{
    article_id: string;
    headline: string;
    source: string;
    source_url: string;
    tier: string;
    confidence: number;
    reason: string;
  }>;
  insights: Array<{
    insight_id: string;
    commodity: string;
    region: string;
    headline: string;
    summary: string;
    direction: "upside_risk" | "downside_risk" | "neutral";
    confidence: number;
    review_points: string[];
    review_required: boolean;
    affected_positions: Array<{
      position_id: string;
      label: string;
      detail: string;
      direction: "LONG" | "SHORT" | "NEUTRAL";
    }>;
    source_citations: Array<{
      name: string;
      url: string;
      source_url: string;
    }>;
    historical_analog?: {
      title: string;
      period: string;
      impact: string;
      relevance_note: string;
    } | null;
  }>;
  workflow_trace: Array<{
    key: string;
    label: string;
    status: "pending" | "running" | "completed" | "warning" | "failed";
    execution_ms: number;
    entities_found: string[];
    reasoning: string;
    confidence_progression?: number | null;
  }>;
  report: {
    summary: string;
    review_required_count: number;
    rejected_source_count: number;
    affected_position_count: number;
  };
};
