import { RealtimeClient, RealtimeChannel, RealtimePresenceState } from '@supabase/realtime-js';
import { supabase } from '../supabase/client';

interface CollaborationUser {
  id: string;
  email: string;
  name?: string;
  avatar?: string;
  color?: string;
  cursor?: {
    x: number;
    y: number;
  };
  selection?: {
    start: number;
    end: number;
  };
}

interface CollaborationEvent {
  type: 'cursor' | 'selection' | 'edit' | 'comment' | 'status';
  userId: string;
  data: any;
  timestamp: number;
}

interface DocumentState {
  id: string;
  content: string;
  version: number;
  lastModified: Date;
  activeUsers: CollaborationUser[];
}

class CollaborationService {
  private realtimeClient: RealtimeClient | null = null;
  private channels: Map<string, RealtimeChannel> = new Map();
  private presenceState: Map<string, RealtimePresenceState> = new Map();
  private documentStates: Map<string, DocumentState> = new Map();
  private currentUser: CollaborationUser | null = null;
  private userColors: string[] = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
    '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2'
  ];

  constructor() {
    this.initializeRealtimeClient();
  }

  private initializeRealtimeClient() {
    // Supabase client already has realtime capabilities
    this.realtimeClient = supabase.realtime;
  }

  // Initialize collaboration for a document
  async joinDocument(documentId: string, user: Partial<CollaborationUser>): Promise<void> {
    try {
      // Set current user with a random color
      this.currentUser = {
        id: user.id || '',
        email: user.email || '',
        name: user.name,
        avatar: user.avatar,
        color: this.getRandomColor()
      };

      // Create or get channel for this document
      const channelName = `document:${documentId}`;
      let channel = this.channels.get(channelName);

      if (!channel) {
        channel = supabase.channel(channelName, {
          config: {
            broadcast: {
              self: false
            },
            presence: {
              key: this.currentUser.id
            }
          }
        });

        // Subscribe to presence changes
        channel.on('presence', { event: 'sync' }, () => {
          const state = channel.presenceState();
          this.handlePresenceSync(documentId, state);
        });

        // Subscribe to presence join events
        channel.on('presence', { event: 'join' }, ({ key, newPresences }) => {
          this.handlePresenceJoin(documentId, key, newPresences);
        });

        // Subscribe to presence leave events
        channel.on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
          this.handlePresenceLeave(documentId, key, leftPresences);
        });

        // Subscribe to broadcast events for collaboration
        channel.on('broadcast', { event: 'cursor' }, (payload) => {
          this.handleCursorUpdate(documentId, payload);
        });

        channel.on('broadcast', { event: 'selection' }, (payload) => {
          this.handleSelectionUpdate(documentId, payload);
        });

        channel.on('broadcast', { event: 'edit' }, (payload) => {
          this.handleEditUpdate(documentId, payload);
        });

        channel.on('broadcast', { event: 'comment' }, (payload) => {
          this.handleCommentUpdate(documentId, payload);
        });

        // Subscribe to the channel
        await channel.subscribe();

        // Track presence
        await channel.track({
          user: this.currentUser,
          online_at: new Date().toISOString()
        });

        this.channels.set(channelName, channel);
      }

      // Initialize document state if not exists
      if (!this.documentStates.has(documentId)) {
        await this.loadDocumentState(documentId);
      }
    } catch (error) {
      console.error('Error joining document collaboration:', error);
      throw error;
    }
  }

  // Leave document collaboration
  async leaveDocument(documentId: string): Promise<void> {
    try {
      const channelName = `document:${documentId}`;
      const channel = this.channels.get(channelName);

      if (channel) {
        await channel.untrack();
        await channel.unsubscribe();
        this.channels.delete(channelName);
        this.documentStates.delete(documentId);
        this.presenceState.delete(documentId);
      }
    } catch (error) {
      console.error('Error leaving document collaboration:', error);
      throw error;
    }
  }

  // Send cursor position
  async sendCursorPosition(documentId: string, x: number, y: number): Promise<void> {
    const channelName = `document:${documentId}`;
    const channel = this.channels.get(channelName);

    if (channel && this.currentUser) {
      await channel.send({
        type: 'broadcast',
        event: 'cursor',
        payload: {
          userId: this.currentUser.id,
          cursor: { x, y },
          timestamp: Date.now()
        }
      });
    }
  }

  // Send selection update
  async sendSelectionUpdate(documentId: string, start: number, end: number): Promise<void> {
    const channelName = `document:${documentId}`;
    const channel = this.channels.get(channelName);

    if (channel && this.currentUser) {
      await channel.send({
        type: 'broadcast',
        event: 'selection',
        payload: {
          userId: this.currentUser.id,
          selection: { start, end },
          timestamp: Date.now()
        }
      });
    }
  }

  // Send edit operation
  async sendEdit(documentId: string, operation: any): Promise<void> {
    const channelName = `document:${documentId}`;
    const channel = this.channels.get(channelName);

    if (channel && this.currentUser) {
      await channel.send({
        type: 'broadcast',
        event: 'edit',
        payload: {
          userId: this.currentUser.id,
          operation,
          timestamp: Date.now()
        }
      });

      // Update local document state
      await this.applyEdit(documentId, operation);
    }
  }

  // Send comment
  async sendComment(documentId: string, comment: {
    text: string;
    position?: number;
    replyTo?: string;
  }): Promise<void> {
    const channelName = `document:${documentId}`;
    const channel = this.channels.get(channelName);

    if (channel && this.currentUser) {
      await channel.send({
        type: 'broadcast',
        event: 'comment',
        payload: {
          userId: this.currentUser.id,
          comment,
          timestamp: Date.now()
        }
      });
    }
  }

  // Handle presence sync
  private handlePresenceSync(documentId: string, state: any): void {
    this.presenceState.set(documentId, state);

    const documentState = this.documentStates.get(documentId);
    if (documentState) {
      documentState.activeUsers = Object.values(state).map((presence: any) => presence.user);
      this.onUsersUpdate(documentId, documentState.activeUsers);
    }
  }

  // Handle presence join
  private handlePresenceJoin(documentId: string, key: string, newPresences: any): void {
    console.log(`User ${key} joined document ${documentId}`);
    this.onUserJoin(documentId, newPresences[0]?.user);
  }

  // Handle presence leave
  private handlePresenceLeave(documentId: string, key: string, leftPresences: any): void {
    console.log(`User ${key} left document ${documentId}`);
    this.onUserLeave(documentId, leftPresences[0]?.user);
  }

  // Handle cursor update
  private handleCursorUpdate(documentId: string, payload: any): void {
    const { userId, cursor } = payload.payload;
    this.onCursorMove(documentId, userId, cursor);
  }

  // Handle selection update
  private handleSelectionUpdate(documentId: string, payload: any): void {
    const { userId, selection } = payload.payload;
    this.onSelectionChange(documentId, userId, selection);
  }

  // Handle edit update
  private async handleEditUpdate(documentId: string, payload: any): Promise<void> {
    const { userId, operation } = payload.payload;

    // Apply the edit to local document state
    await this.applyEdit(documentId, operation);

    this.onDocumentEdit(documentId, userId, operation);
  }

  // Handle comment update
  private handleCommentUpdate(documentId: string, payload: any): void {
    const { userId, comment } = payload.payload;
    this.onCommentAdded(documentId, userId, comment);
  }

  // Apply edit operation to document
  private async applyEdit(documentId: string, operation: any): Promise<void> {
    const documentState = this.documentStates.get(documentId);
    if (!documentState) return;

    // Apply operational transformation or CRDT logic here
    // This is a simplified version
    if (operation.type === 'insert') {
      const before = documentState.content.substring(0, operation.position);
      const after = documentState.content.substring(operation.position);
      documentState.content = before + operation.text + after;
    } else if (operation.type === 'delete') {
      const before = documentState.content.substring(0, operation.position);
      const after = documentState.content.substring(operation.position + operation.length);
      documentState.content = before + after;
    } else if (operation.type === 'replace') {
      documentState.content = operation.content;
    }

    documentState.version++;
    documentState.lastModified = new Date();

    // Save to database
    await this.saveDocumentState(documentId, documentState);
  }

  // Load document state
  private async loadDocumentState(documentId: string): Promise<void> {
    try {
      // Load from database
      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .eq('id', documentId)
        .single();

      if (error) throw error;

      this.documentStates.set(documentId, {
        id: documentId,
        content: data.content || '',
        version: data.version || 1,
        lastModified: new Date(data.updated_at),
        activeUsers: []
      });
    } catch (error) {
      console.error('Error loading document state:', error);

      // Create default state if document doesn't exist
      this.documentStates.set(documentId, {
        id: documentId,
        content: '',
        version: 1,
        lastModified: new Date(),
        activeUsers: []
      });
    }
  }

  // Save document state
  private async saveDocumentState(documentId: string, state: DocumentState): Promise<void> {
    try {
      await supabase
        .from('documents')
        .upsert({
          id: documentId,
          content: state.content,
          version: state.version,
          updated_at: state.lastModified.toISOString()
        });
    } catch (error) {
      console.error('Error saving document state:', error);
    }
  }

  // Get random color for user
  private getRandomColor(): string {
    return this.userColors[Math.floor(Math.random() * this.userColors.length)];
  }

  // Get document state
  getDocumentState(documentId: string): DocumentState | undefined {
    return this.documentStates.get(documentId);
  }

  // Get active users for document
  getActiveUsers(documentId: string): CollaborationUser[] {
    const state = this.documentStates.get(documentId);
    return state?.activeUsers || [];
  }

  // Callback handlers (to be overridden by consumers)
  onUsersUpdate(documentId: string, users: CollaborationUser[]): void {
    // Override this method to handle users update
  }

  onUserJoin(documentId: string, user: CollaborationUser): void {
    // Override this method to handle user join
  }

  onUserLeave(documentId: string, user: CollaborationUser): void {
    // Override this method to handle user leave
  }

  onCursorMove(documentId: string, userId: string, cursor: { x: number; y: number }): void {
    // Override this method to handle cursor movement
  }

  onSelectionChange(documentId: string, userId: string, selection: { start: number; end: number }): void {
    // Override this method to handle selection change
  }

  onDocumentEdit(documentId: string, userId: string, operation: any): void {
    // Override this method to handle document edit
  }

  onCommentAdded(documentId: string, userId: string, comment: any): void {
    // Override this method to handle comment addition
  }

  // Clean up all connections
  async disconnect(): Promise<void> {
    for (const [documentId] of this.channels) {
      await this.leaveDocument(documentId.replace('document:', ''));
    }
  }
}

// Export singleton instance
export const collaborationService = new CollaborationService();

// Export class for testing
export default CollaborationService;