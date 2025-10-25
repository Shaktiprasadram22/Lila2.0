/**
 * Tic-Tac-Toe Multiplayer Server
 * Complete Nakama server implementation with match handler and RPCs
 */

const OpCode = {
  MOVE: 1,
  UPDATE: 2,
  GAME_OVER: 3,
};

/**
 * Initialize a new Tic-Tac-Toe match
 */
const matchInit = function (ctx, logger, nk, params) {
  logger.info('Match initialized');

  const state = {
    board: ['', '', '', '', '', '', '', '', ''],
    playerX: '',
    playerO: '',
    currentTurn: '',
    winner: null,
    isDraw: false,
    gameOver: false,
    moveCount: 0,
  };

  const label = {
    open: 1,
  };

  return {
    state: state,
    tickRate: 1,
    label: JSON.stringify(label),
  };
};

/**
 * Handle player joining attempt
 */
const matchJoinAttempt = function (ctx, logger, nk, dispatcher, tick, state, presence, metadata) {
  if (state.playerX && state.playerO) {
    return {
      state: state,
      accept: false,
      rejectMessage: 'Match is full',
    };
  }

  logger.info('Player ' + presence.userId + ' attempting to join');
  return {
    state: state,
    accept: true,
  };
};

/**
 * Handle player successfully joining
 */
const matchJoin = function (ctx, logger, nk, dispatcher, tick, state, presences) {
  for (const presence of presences) {
    if (!state.playerX) {
      state.playerX = presence.userId;
      logger.info('Player ' + presence.userId + ' assigned as X');
    } else if (!state.playerO) {
      state.playerO = presence.userId;
      logger.info('Player ' + presence.userId + ' assigned as O');
      
      state.currentTurn = state.playerX;
      
      const label = { open: 0 };
      dispatcher.matchLabelUpdate(JSON.stringify(label));
    }

    const message = JSON.stringify({
      board: state.board,
      playerX: state.playerX,
      playerO: state.playerO,
      currentTurn: state.currentTurn,
      yourSymbol: presence.userId === state.playerX ? 'X' : 'O',
    });
    dispatcher.broadcastMessage(OpCode.UPDATE, message);
  }

  return { state: state };
};

/**
 * Handle player leaving
 */
const matchLeave = function (ctx, logger, nk, dispatcher, tick, state, presences) {
  for (const presence of presences) {
    logger.info('Player ' + presence.userId + ' left the match');
    
    if (!state.gameOver) {
      const remainingPlayer = presence.userId === state.playerX ? state.playerO : state.playerX;
      if (remainingPlayer) {
        state.winner = remainingPlayer;
        state.gameOver = true;
        
        updateLeaderboard(nk, logger, state.winner, state.playerX === state.winner ? state.playerO : state.playerX);
        
        const message = JSON.stringify({
          gameOver: true,
          winner: state.winner,
          reason: 'opponent_left',
        });
        dispatcher.broadcastMessage(OpCode.GAME_OVER, message);
      }
    }
  }

  return { state: state };
};

/**
 * Main game loop - processes moves
 */
const matchLoop = function (ctx, logger, nk, dispatcher, tick, state, messages) {
  for (const message of messages) {
    if (message.opCode === OpCode.MOVE) {
      const data = JSON.parse(nk.binaryToString(message.data));
      const position = data.position;

      if (state.gameOver) {
        logger.warn('Move attempted after game over');
        continue;
      }

      if (message.sender.userId !== state.currentTurn) {
        logger.warn('Invalid turn: ' + message.sender.userId);
        continue;
      }

      if (position < 0 || position > 8 || state.board[position] !== '') {
        logger.warn('Invalid position: ' + position);
        continue;
      }

      const symbol = message.sender.userId === state.playerX ? 'X' : 'O';
      state.board[position] = symbol;
      state.moveCount++;

      logger.info('Player ' + message.sender.userId + ' (' + symbol + ') moved to position ' + position);

      const winner = checkWinner(state.board);
      if (winner) {
        state.winner = message.sender.userId;
        state.gameOver = true;
        
        const loser = state.playerX === state.winner ? state.playerO : state.playerX;
        updateLeaderboard(nk, logger, state.winner, loser);
        
        const gameOverMessage = JSON.stringify({
          board: state.board,
          gameOver: true,
          winner: state.winner,
          winningLine: getWinningLine(state.board),
        });
        dispatcher.broadcastMessage(OpCode.GAME_OVER, gameOverMessage);
      } else if (state.moveCount === 9) {
        state.isDraw = true;
        state.gameOver = true;
        
        const gameOverMessage = JSON.stringify({
          board: state.board,
          gameOver: true,
          isDraw: true,
        });
        dispatcher.broadcastMessage(OpCode.GAME_OVER, gameOverMessage);
      } else {
        state.currentTurn = state.currentTurn === state.playerX ? state.playerO : state.playerX;
        
        const updateMessage = JSON.stringify({
          board: state.board,
          currentTurn: state.currentTurn,
          lastMove: position,
        });
        dispatcher.broadcastMessage(OpCode.UPDATE, updateMessage);
      }
    }
  }

  return { state: state };
};

/**
 * Handle match termination
 */
const matchTerminate = function (ctx, logger, nk, dispatcher, tick, state, graceSeconds) {
  logger.info('Match terminated');
  return { state: state };
};

/**
 * Check for winner
 */
function checkWinner(board) {
  const winPatterns = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
  ];

  for (const pattern of winPatterns) {
    const a = pattern[0];
    const b = pattern[1];
    const c = pattern[2];
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return true;
    }
  }

  return false;
}

/**
 * Get winning line positions
 */
function getWinningLine(board) {
  const winPatterns = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
  ];

  for (const pattern of winPatterns) {
    const a = pattern[0];
    const b = pattern[1];
    const c = pattern[2];
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return pattern;
    }
  }

  return null;
}

/**
 * Update leaderboard
 */
function updateLeaderboard(nk, logger, winnerId, loserId) {
  try {
    nk.leaderboardRecordWrite(
      'tictactoe_wins',
      winnerId,
      winnerId,
      1,
      0,
      null,
      null
    );

    logger.info('Updated leaderboard: ' + winnerId + ' won');
  } catch (error) {
    logger.error('Failed to update leaderboard: ' + error);
  }
}

/**
 * RPC: Find or create match
 */
const rpcFindMatch = function (ctx, logger, nk, payload) {
  logger.info('Player ' + ctx.userId + ' looking for a match');

  const matches = nk.matchList(10, true, '', 1, 10, '{"open":1}');

  if (matches.length > 0) {
    const matchId = matches[0].matchId;
    logger.info('Found open match: ' + matchId);
    return JSON.stringify({ matchId: matchId });
  }

  const matchId = nk.matchCreate('tictactoe', {});
  logger.info('Created new match: ' + matchId);
  
  return JSON.stringify({ matchId: matchId });
};

/**
 * RPC: Get leaderboard
 */
const rpcGetLeaderboard = function (ctx, logger, nk, payload) {
  try {
    const limit = 10;
    const records = nk.leaderboardRecordsList('tictactoe_wins', [], limit, '', 0);
    
    const leaderboard = records.records ? records.records.map(function(record) {
      return {
        userId: record.ownerId,
        username: record.username,
        wins: record.score,
        rank: record.rank,
      };
    }) : [];

    logger.info('Fetched leaderboard with ' + leaderboard.length + ' entries');
    return JSON.stringify({ leaderboard: leaderboard });
  } catch (error) {
    logger.error('Failed to fetch leaderboard: ' + error);
    return JSON.stringify({ error: 'Failed to fetch leaderboard' });
  }
};

/**
 * Initialize module
 */
function InitModule(ctx, logger, nk, initializer) {
  logger.info('Tic-Tac-Toe server module loaded');

  initializer.registerMatch('tictactoe', {
    matchInit: matchInit,
    matchJoinAttempt: matchJoinAttempt,
    matchJoin: matchJoin,
    matchLeave: matchLeave,
    matchLoop: matchLoop,
    matchTerminate: matchTerminate,
  });

  initializer.registerRpc('find_match', rpcFindMatch);
  initializer.registerRpc('get_leaderboard', rpcGetLeaderboard);

  try {
    nk.leaderboardCreate('tictactoe_wins', false, 'incr', 'desc', 'best');
    logger.info('Leaderboard created');
  } catch (error) {
    logger.info('Leaderboard already exists');
  }
}

// Required for Nakama to load the module
!InitModule && InitModule.bind(null);
