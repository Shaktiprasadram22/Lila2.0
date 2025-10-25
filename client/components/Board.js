/**
 * Board Component
 * Displays the 3x3 Tic-Tac-Toe grid
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import Cell from './Cell';

export default function Board({ board, onCellPress, disabled, winningLine }) {
  const renderRow = (startIndex) => {
    return (
      <View style={styles.row}>
        {[0, 1, 2].map((offset) => {
          const index = startIndex + offset;
          const isWinning = winningLine && winningLine.includes(index);
          
          return (
            <Cell
              key={index}
              value={board[index]}
              onPress={() => onCellPress(index)}
              disabled={disabled}
              isWinning={isWinning}
            />
          );
        })}
      </View>
    );
  };

  return (
    <View style={styles.board}>
      {renderRow(0)}
      {renderRow(3)}
      {renderRow(6)}
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
  },
});
