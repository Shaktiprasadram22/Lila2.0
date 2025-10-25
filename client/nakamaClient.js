/**
 * Nakama Client Integration
 * Handles connection, authentication, and real-time communication
 */

import { Client, Session } from '@heroiclabs/nakama-js';
import 'react-native-get-random-values';

// Configuration
const SERVER_KEY = 'defaultkey';
const HOST = '192.168.1.100'; // Change this to your local IP address
const PORT = '7350';
const USE_SSL = false;

class NakamaService {
  constructor() {
    this.client = null;
    this.session = null;
    this.socket = null;
    this.currentMatch = null;
  }

  /**
   * Initialize Nakama client
   */
  initialize() {
    this.client = new Client(SERVER_KEY, HOST, PORT, USE_SSL);
    console.log('Nakama client initialized');
  }

  /**
   * Authenticate user with device ID
   * Creates a new account if it doesn't exist
   */
  async authenticate(deviceId) {
    try {
      this.session = await this.client.authenticateDevice(deviceId, true, deviceId);
      console.log('Authenticated:', this.session.user_id);
      return this.session;
    } catch (error) {
      console.error('Authentication failed:', error);
      throw error;
    }
  }

  /**
   * Create socket connection for real-time communication
   */
  async createSocket() {
    try {
      this.socket = this.client.createSocket(USE_SSL, false);
      await this.socket.connect(this.session);
      console.log('Socket connected');
      return this.socket;
    } catch (error) {
      console.error('Socket connection failed:', error);
      throw error;
    }
  }

  /**
   * Find or create a match via RPC
   */
  async findMatch() {
    try {
      const response = await this.client.rpc(this.session, 'find_match', '{}');
      const data = JSON.parse(response.payload);
      console.log('Match found/created:', data.matchId);
      return data.matchId;
    } catch (error) {
      console.error('Find match failed:', error);
      throw error;
    }
  }

  /**
   * Join a match
   */
  async joinMatch(matchId) {
    try {
      const match = await this.socket.joinMatch(matchId);
      this.currentMatch = match;
      console.log('Joined match:', matchId);
      return match;
    } catch (error) {
      console.error('Join match failed:', error);
      throw error;
    }
  }

  /**
   * Send a move to the server
   */
  sendMove(position) {
    if (!this.socket || !this.currentMatch) {
      console.error('Not connected to a match');
      return;
    }

    const opCode = 1; // MOVE
    const data = { position };
    
    this.socket.sendMatchState(
      this.currentMatch.match_id,
      opCode,
      JSON.stringify(data)
    );
    
    console.log('Move sent:', position);
  }

  /**
   * Leave current match
   */
  async leaveMatch() {
    if (!this.socket || !this.currentMatch) {
      return;
    }

    try {
      await this.socket.leaveMatch(this.currentMatch.match_id);
      this.currentMatch = null;
      console.log('Left match');
    } catch (error) {
      console.error('Leave match failed:', error);
    }
  }

  /**
   * Get leaderboard
   */
  async getLeaderboard() {
    try {
      const response = await this.client.rpc(this.session, 'get_leaderboard', '{}');
      const data = JSON.parse(response.payload);
      console.log('Leaderboard fetched:', data.leaderboard?.length || 0, 'entries');
      return data.leaderboard || [];
    } catch (error) {
      console.error('Get leaderboard failed:', error);
      return [];
    }
  }

  /**
   * Disconnect from server
   */
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.currentMatch = null;
    console.log('Disconnected from server');
  }
}

// Export singleton instance
export default new NakamaService();
