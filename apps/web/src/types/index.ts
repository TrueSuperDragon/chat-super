export interface UserProfile {
    id: string;
    loginId?: string;
    username: string;
    displayName: string;
    slogan: string | null;
    avatarUrl: string | null;
    joinTime: string
}

export interface Contact {
    id: string;
    alias: string | null;
    user: UserProfile;
}

export interface Attachment {
    id: string;
    fileName: string;
    mimeType: string;
    size: number;
    publicUrl: string;
}

export interface Message {
    id: string;
    conversationId: string;
    senderId: string;
    sender: UserProfile;
    type: 'TEXT' | 'VOICE' | 'SYSTEM';
    content: string;
    clientMessageId: string;
    attachment: Attachment | null;
    replyToMessage: {
        id: string;
        content: string;
        sender: Pick<UserProfile, 'id' | 'username' | 'displayName'>;
        recalledAt: string | null;
    } | null;
    recalledAt: string | null;
    sequence: number;
    createdAt: string;
    status?: 'sending' | 'sent' | 'read' | 'failed';
}

export interface Conversation {
    id: string;
    type: 'DIRECT' | 'GROUP';
    title: string;
    avatarUrl: string | null;
    members: UserProfile[];
    latestMessage: Message | null;
    unreadCount: number;
}

export interface MessageListResponse {
    items: Message[];
    hasMore: boolean;
}
