/**
 * Tic-Tac-Toe Multiplayer App
 * Main application component with game logic and UI
 */

import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Crypto from 'expo-crypto';
import Board from './components/Board';
import nakamaClient from './nakamaClient';

// Game states
const SCREEN = {
  MENU: 'menu',
  CONNECTING: 'connecting',
  FINDING_MATCH: 'finding_match',
  WAITING_FOR_PLAYER: 'waiting_for_player',
  PLAYING: 'playing',
  GAME_OVER: 'game_over',
  LEADERBOARD: 'leaderboard',
};

export default function App() {
  const [screen, setScreen] = useState(SCREEN.MENU);
  const [nickname, setNickname] = useState('');
  const [board, setBoard] = useState(Array(9).fill(''));
  const [mySymbol, setMySymbol] = useState('');
  const [currentTurn, setCurrentTurn] = useState('');
  const [gameOver, setGameOver] = useState(false);
  const [winner, setWinner] = useState(null);
  const [isDraw, setIsDraw] = useState(false);
  const [winningLine, setWinningLine] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [myUserId, setMyUserId] = useState('');

  useEffect(() => {
    // Initialize Nakama client on app start
    nakamaClient.initialize();
  }, []);

  /**
   * Connect to server and authenticate
   */
  const connectToServer = async () => {
    try {
      setScreen(SCREEN.CONNECTING);
      
      // Generate or retrieve device ID
      const deviceId = await Crypto.getRandomBytesAsync(16).then(bytes => 
        Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('')
      );
      
      // Authenticate
      const session = await nakamaClient.authenticate(deviceId);
      setMyUserId(session.user_id);
      
      // Create socket connection
      await nakamaClient.createSocket();
      
      // Setup socket listeners
      setupSocketListeners();
      
      return true;
    } catch (error) {
      Alert.alert('Connection Error', 'Failed to connect to server. Please try again.');
      setScreen(SCREEN.MENU);
      return false;
    }
  };

  /**
   * Setup real-time message listeners
   */
  const setupSocketListeners = () => {
    const socket = nakamaClient.socket;
    
    // Listen for match state updates
    socket.onmatchdata = (matchData) => {
      const opCode = matchData.op_code;
      const data = JSON.parse(new TextDecoder().decode(matchData.data));
      
      console.log('Match data received:', opCode, data);
      
      if (opCode === 2) {
        // UPDATE
        handleGameUpdate(data);
      } else if (opCode === 3) {
        // GAME_OVER
        handleGameOver(data);
      }
    };
    
    // Listen for match presence changes
    socket.onmatchpresence = (matchPresence) => {
      console.log('Match presence:', matchPresence);
      
      if (matchPresence.joins && matchPresence.joins.length > 0) {
        // Another player joined
        if (screen === SCREEN.WAITING_FOR_PLAYER) {
          setScreen(SCREEN.PLAYING);
        }
      }
      
      if (matchPresence.leaves && matchPresence.leaves.length > 0) {
        // Player left
        Alert.alert('Player Left', 'Your opponent has left the game.');
        returnToMenu();
      }
    };
  };

  /**
   * Handle game state updates from server
   */
  const handleGameUpdate = (data) => {
    if (data.board) {
      setBoard(data.board);
    }
    
    if (data.currentTurn) {
      setCurrentTurn(data.currentTurn);
    }
    
    if (data.yourSymbol) {
      setMySymbol(data.yourSymbol);
      setScreen(SCREEN.PLAYING);
    }
  };

  /**
   * Handle game over message from server
   */
  const handleGameOver = (data) => {
    setBoard(data.board || board);
    setGameOver(true);
    setWinner(data.winner);
    setIsDraw(data.isDraw || false);
    setWinningLine(data.winningLine || null);
    setScreen(SCREEN.GAME_OVER);
  };

  /**
   * Start matchmaking
   */
  const playOnline = async () => {
    const connected = await connectToServer();
    if (!connected) return;
    
    try {
      setScreen(SCREEN.FINDING_MATCH);
      
      // Find or create a match
      const matchId = await nakamaClient.findMatch();
      
      // Join the match
      const match = await nakamaClient.joinMatch(matchId);
      
      // Check if we're waiting for another player
      if (match.presences.length === 1) {
        setScreen(SCREEN.WAITING_FOR_PLAYER);
      } else {
        setScreen(SCREEN.PLAYING);
      }
      
      // Reset game state
      setBoard(Array(9).fill(''));
      setGameOver(false);
      setWinner(null);
      setIsDraw(false);
      setWinningLine(null);
      
    } catch (error) {
      Alert.alert('Matchmaking Error', 'Failed to find a match. Please try again.');
      setScreen(SCREEN.MENU);
    }
  };

  /**
   * Handle cell press (player move)
   */
  const handleCellPress = (position) => {
    if (gameOver || currentTurn !== myUserId || board[position] !== '') {
      return;
    }
    
    // Send move to server
    nakamaClient.sendMove(position);
  };

  /**
   * View leaderboard
   */
  const viewLeaderboard = async () => {
    const connected = await connectToServer();
    if (!connected) return;
    
    try {
      setScreen(SCREEN.LEADERBOARD);
      const data = await nakamaClient.getLeaderboard();
      setLeaderboard(data);
    } catch (error) {
      Alert.alert('Error', 'Failed to load leaderboard.');
      setScreen(SCREEN.MENU);
    }
  };

  /**
   * Return to main menu
   */
  const returnToMenu = async () => {
    await nakamaClient.leaveMatch();
    nakamaClient.disconnect();
    setScreen(SCREEN.MENU);
    setBoard(Array(9).fill(''));
    setGameOver(false);
    setWinner(null);
    setIsDraw(false);
    setMySymbol('');
    setCurrentTurn('');
  };

  /**
   * Play again
   */
  const playAgain = async () => {
    await nakamaClient.leaveMatch();
    playOnline();
  };

  // Render different screens
  const renderScreen = () => {
    switch (screen) {
      case SCREEN.MENU:
        return renderMenu();
      case SCREEN.CONNECTING:
        return renderLoading('Connecting to server...');
      case SCREEN.FINDING_MATCH:
        return renderLoading('Finding a match...');
      case SCREEN.WAITING_FOR_PLAYER:
        return renderLoading('Waiting for opponent...');
      case SCREEN.PLAYING:
        return renderGame();
      case SCREEN.GAME_OVER:
        return renderGameOver();
      case SCREEN.LEADERBOARD:
        return renderLeaderboard();
      default:
        return renderMenu();
    }
  };

  /**
   * Render main menu
   */
  const renderMenu = () => (
    <View style={styles.menuContainer}>
      <Text style={styles.title}>TIC TAC TOE</Text>
      <Text style={styles.subtitle}>Multiplayer</Text>
      
      <TouchableOpacity style={styles.button} onPress={playOnline}>
        <Text style={styles.buttonText}>Play Online</Text>
      </TouchableOpacity>
      
      <TouchableOpacity style={[styles.button, styles.secondaryButton]} onPress={viewLeaderboard}>
        <Text style={styles.buttonText}>Leaderboard</Text>
      </TouchableOpacity>
    </View>
  );

  /**
   * Render loading screen
   */
  const renderLoading = (message) => (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#00d9ff" />
      <Text style={styles.loadingText}>{message}</Text>
      {screen === SCREEN.FINDING_MATCH && (
        <Text style={styles.loadingSubtext}>It usually takes 5-30 seconds</Text>
      )}
    </View>
  );

  /**
   * Render game screen
   */
  const renderGame = () => {
    const isMyTurn = currentTurn === myUserId;
    
    return (
      <View style={styles.gameContainer}>
        <View style={styles.gameHeader}>
          <Text style={styles.symbolText}>You are: {mySymbol}</Text>
          <Text style={[styles.turnText, isMyTurn && styles.myTurnText]}>
            {isMyTurn ? "Your Turn" : "Opponent's Turn"}
          </Text>
        </View>
        
        <Board
          board={board}
          onCellPress={handleCellPress}
          disabled={!isMyTurn || gameOver}
          winningLine={winningLine}
        />
        
        <TouchableOpacity style={styles.leaveButton} onPress={returnToMenu}>
          <Text style={styles.leaveButtonText}>Leave Match</Text>
        </TouchableOpacity>
      </View>
    );
  };

  /**
   * Render game over screen
   */
  const renderGameOver = () => {
    let resultText = '';
    let resultColor = '#fff';
    let points = 0;
    
    if (isDraw) {
      resultText = 'DRAW';
      resultColor = '#ffa500';
    } else if (winner === myUserId) {
      resultText = 'YOU WIN!';
      resultColor = '#00ff00';
      points = 200;
    } else {
      resultText = 'YOU LOSE';
      resultColor = '#ff0000';
    }
    
    return (
      <View style={styles.gameOverContainer}>
        <Text style={[styles.resultText, { color: resultColor }]}>
          {resultText}
        </Text>
        
        {points > 0 && (
          <Text style={styles.pointsText}>+{points} pts</Text>
        )}
        
        <Board
          board={board}
          onCellPress={() => {}}
          disabled={true}
          winningLine={winningLine}
        />
        
        <View style={styles.gameOverButtons}>
          <TouchableOpacity style={styles.button} onPress={playAgain}>
            <Text style={styles.buttonText}>Play Again</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={[styles.button, styles.secondaryButton]} onPress={returnToMenu}>
            <Text style={styles.buttonText}>Main Menu</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  /**
   * Render leaderboard screen
   */
  const renderLeaderboard = () => (
    <View style={styles.leaderboardContainer}>
      <Text style={styles.title}>Leaderboard</Text>
      
      <ScrollView style={styles.leaderboardList}>
        {leaderboard.length === 0 ? (
          <Text style={styles.emptyText}>No players yet</Text>
        ) : (
          leaderboard.map((player, index) => (
            <View key={player.userId} style={styles.leaderboardItem}>
              <Text style={styles.rankText}>{index + 1}.</Text>
              <Text style={styles.usernameText}>
                {player.username || `Player ${player.userId.substring(0, 8)}`}
              </Text>
              <Text style={styles.winsText}>{player.wins}W</Text>
              <Text style={styles.scoreText}>{player.wins * 100}</Text>
            </View>
          ))
        )}
      </ScrollView>
      
      <TouchableOpacity style={styles.button} onPress={returnToMenu}>
        <Text style={styles.buttonText}>Back</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      {renderScreen()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  menuContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 24,
    color: '#00d9ff',
    marginBottom: 60,
  },
  button: {
    backgroundColor: '#00d9ff',
    paddingHorizontal: 40,
    paddingVertical: 15,
    borderRadius: 25,
    marginVertical: 10,
    minWidth: 200,
    alignItems: 'center',
  },
  secondaryButton: {
    backgroundColor: '#533483',
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#fff',
    fontSize: 20,
    marginTop: 20,
  },
  loadingSubtext: {
    color: '#888',
    fontSize: 14,
    marginTop: 10,
  },
  gameContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  gameHeader: {
    marginBottom: 30,
    alignItems: 'center',
  },
  symbolText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  turnText: {
    color: '#888',
    fontSize: 18,
  },
  myTurnText: {
    color: '#00ff00',
    fontWeight: 'bold',
  },
  leaveButton: {
    marginTop: 30,
    paddingHorizontal: 30,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#e94560',
  },
  leaveButtonText: {
    color: '#e94560',
    fontSize: 16,
    fontWeight: 'bold',
  },
  gameOverContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  resultText: {
    fontSize: 48,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  pointsText: {
    fontSize: 24,
    color: '#ffd700',
    marginBottom: 30,
  },
  gameOverButtons: {
    marginTop: 30,
    width: '100%',
    alignItems: 'center',
  },
  leaderboardContainer: {
    flex: 1,
    padding: 20,
    paddingTop: 60,
  },
  leaderboardList: {
    flex: 1,
    marginVertical: 20,
  },
  leaderboardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#16213e',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
  },
  rankText: {
    color: '#00d9ff',
    fontSize: 20,
    fontWeight: 'bold',
    width: 40,
  },
  usernameText: {
    flex: 1,
    color: '#fff',
    fontSize: 16,
  },
  winsText: {
    color: '#00ff00',
    fontSize: 16,
    marginRight: 10,
  },
  scoreText: {
    color: '#ffd700',
    fontSize: 18,
    fontWeight: 'bold',
    width: 60,
    textAlign: 'right',
  },
  emptyText: {
    color: '#888',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 50,
  },
});
