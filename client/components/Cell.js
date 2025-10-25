/**
 * Cell Component
 * Represents a single cell in the Tic-Tac-Toe board
 */

import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';

export default function Cell({ value, onPress, disabled, isWinning }) {
  return (
    <TouchableOpacity
      style={[
        styles.cell,
        isWinning && styles.winningCell,
        disabled && styles.disabledCell,
      ]}
      onPress={onPress}
      disabled={disabled || value !== ''}
    >
      <Text style={[
        styles.cellText,
        value === 'X' ? styles.xText : styles.oText,
      ]}>
        {value}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  cell: {
    width: 100,
    height: 100,
    backgroundColor: '#16213e',
    justifyContent: 'center',
    alignItems: 'center',
    margin: 4,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#0f3460',
  },
  cellText: {
    fontSize: 48,
    fontWeight: 'bold',
  },
  xText: {
    color: '#e94560',
  },
  oText: {
    color: '#00d9ff',
  },
  winningCell: {
    backgroundColor: '#533483',
    borderColor: '#7b2cbf',
  },
  disabledCell: {
    opacity: 0.6,
  },
});
