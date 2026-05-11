import React, { useState, useRef } from 'react';
import { View, PanResponder, StyleSheet } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { useThemeColors } from '../../hooks/use-theme-colors'; 

interface PatternUnlockProps {
  onComplete: (pattern: number[]) => void;
  containerSize?: number;
}

const CONTAINER_SIZE = 280; 
const PADDING = 42; 
const GAP = (CONTAINER_SIZE - PADDING * 2) / 2;

const getDotCoords = (index: number) => ({
  x: PADDING + (index % 3) * GAP,
  y: PADDING + Math.floor(index / 3) * GAP,
});

const getIntermediateDot = (start: number, end: number) => {
  const crossOvers: Record<string, number> = {
    '0-2': 1, '2-0': 1,
    '3-5': 4, '5-3': 4,
    '6-8': 7, '8-6': 7,
    '0-6': 3, '6-0': 3,
    '1-7': 4, '7-1': 4,
    '2-8': 5, '8-2': 5,
    '0-8': 4, '8-0': 4,
    '2-6': 4, '6-2': 4,
  };
  return crossOvers[`${start}-${end}`];
};

export function PatternUnlock({ onComplete }: PatternUnlockProps) {
  const [pattern, setPattern] = useState<number[]>([]);
  const [currentPos, setCurrentPos] = useState<{ x: number; y: number } | null>(null);
  
  const patternRef = useRef<number[]>([]);
  const colors = useThemeColors(); // <--- Chamamos o nosso Hook aqui

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        patternRef.current = [];
        setPattern([]);
        handleTouch(evt.nativeEvent.locationX, evt.nativeEvent.locationY);
      },
      onPanResponderMove: (evt) => {
        setCurrentPos({ x: evt.nativeEvent.locationX, y: evt.nativeEvent.locationY });
        handleTouch(evt.nativeEvent.locationX, evt.nativeEvent.locationY);
      },
      onPanResponderRelease: () => {
        setCurrentPos(null);
        if (patternRef.current.length > 0) {
          onComplete(patternRef.current);
          
          setTimeout(() => {
            patternRef.current = [];
            setPattern([]);
          }, 1000);
        }
      },
    })
  ).current;

  const handleTouch = (x: number, y: number) => {
    for (let i = 0; i < 9; i++) {
      const coords = getDotCoords(i);
      const dist = Math.sqrt(Math.pow(coords.x - x, 2) + Math.pow(coords.y - y, 2));
      
      if (dist < 30) {
        const currentLength = patternRef.current.length;

        if (currentLength >= 2 && patternRef.current[currentLength - 2] === i) {
          patternRef.current = patternRef.current.slice(0, -1);
          setPattern([...patternRef.current]);
          break;
        } 
        else if (!patternRef.current.includes(i)) {
          if (currentLength > 0) {
            const lastDot = patternRef.current[currentLength - 1];
            const intermediate = getIntermediateDot(lastDot, i);
            if (intermediate !== undefined && !patternRef.current.includes(intermediate)) {
              patternRef.current = [...patternRef.current, intermediate];
            }
          }
          patternRef.current = [...patternRef.current, i];
          setPattern([...patternRef.current]);
          break;
        }
      }
    }
  };

  return (
    <View
      {...panResponder.panHandlers}
      className="bg-surface border border-border rounded-[32px] overflow-hidden shadow-lg shadow-black/5"
      style={{ width: CONTAINER_SIZE, height: CONTAINER_SIZE }}
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        
        <Svg width="100%" height="100%">
          {pattern.map((dot, index) => {
            if (index === 0) return null;
            const prev = getDotCoords(pattern[index - 1]);
            const curr = getDotCoords(dot);
            return (
              <Line 
                key={`line-${index}`} 
                x1={prev.x} y1={prev.y} 
                x2={curr.x} y2={curr.y} 
                stroke={colors.primary} // <--- Corrigido com o Hook
                strokeWidth="4" 
                strokeLinecap="round" 
              />
            );
          })}
          
          {currentPos && pattern.length > 0 && (
            <Line
              x1={getDotCoords(pattern[pattern.length - 1]).x}
              y1={getDotCoords(pattern[pattern.length - 1]).y}
              x2={currentPos.x}
              y2={currentPos.y}
              stroke={colors.primary} // <--- Corrigido com o Hook
              strokeWidth="4"
              strokeLinecap="round"
              opacity={0.6} 
            />
          )}
        </Svg>

        {[...Array(9)].map((_, i) => {
          const coords = getDotCoords(i);
          const isActive = pattern.includes(i);
          
          return (
            <View
              key={i}
              className={`absolute w-14 h-14 -ml-7 -mt-7 rounded-full items-center justify-center border-2 ${
                isActive ? 'border-primary bg-primary/10' : 'border-border bg-transparent'
              }`}
              style={{ left: coords.x, top: coords.y }}
            >
              {isActive && (
                <View className="w-3.5 h-3.5 rounded-full bg-primary" />
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}