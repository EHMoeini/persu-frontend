/** Wire and UI models for the Persu AI assistant (آرنا) chat feature. */

export type TChatRole = 'user' | 'assistant';

export type TChatAuthScope = 'authenticated' | 'guest';

export type TChatErrorAction = 'retry' | 'reauth' | 'reset_session' | 'none';

export interface IChatLinkItem {
    label: string;
    href: string;
    external?: boolean;
}

export interface IChatRequest {
    session_id: string;
    message: string;
}

export interface IChatResponseData {
    reply: string;
    intent?: string;
    match_type?: string;
    facilities?: unknown[];
    booking_status?: string;
    action?: unknown;
    invoice?: unknown;
    quick_replies?: string[];
    llm_status?: unknown;
}

export interface IChatResponse {
    status: 'success';
    session_id: string;
    data: IChatResponseData;
}

export interface IChatMessage {
    id: string;
    role: TChatRole;
    text: string;
    createdAt: string;
    quickReplies?: string[];
    links?: IChatLinkItem[];
}

export interface IChatSessionState {
    sessionId: string;
    authScope: TChatAuthScope;
    messages: IChatMessage[];
}

export interface IChatErrorState {
    message: string;
    action: TChatErrorAction;
}

export interface IChatSessionSummary {
    session_id: string;
    title: string;
    updated_at: string;
    message_count: number;
    preview: string;
}

export interface IChatSessionsResponse {
    status: 'success';
    sessions: IChatSessionSummary[];
}

export interface IChatServerMessage {
    role: TChatRole;
    content: string;
}

export interface IChatSessionDetailData {
    title: string;
    updated_at: string;
    messages: IChatServerMessage[];
    facilities?: unknown[];
}

export interface IChatSessionDetailResponse {
    status: 'success';
    session_id: string;
    data: IChatSessionDetailData;
}
