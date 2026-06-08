import React, { useState, useRef, useEffect } from 'react';
import { View, PanResponder, StyleSheet, InteractionManager } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { useThemeColors } from '../../hooks/use-theme-colors'; 

interface PatternUnlockProps {
  onComplete: (pattern: number[]) => void;
  containerSize?: number;
  disabled?: boolean;
}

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

export function PatternUnlock({ onComplete, containerSize = 280, disabled = false }: PatternUnlockProps) {
  const [pattern, setPattern] = useState<number[]>([]);
  const [currentPos, setCurrentPos] = useState<{ x: number; y: number } | null>(null);
  
  const patternRef = useRef<number[]>([]);
  const colors = useThemeColors(); 

  // ✅ CORREÇÃO DE TYPESCRIPT AQUI: Tipagem nativa compatível com React Native e valor inicial 'null'
  const timerComplete = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timerReset = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerComplete.current) clearTimeout(timerComplete.current);
      if (timerReset.current) clearTimeout(timerReset.current);
    };
  }, []);

  const PADDING = 42; 
  const GAP = (containerSize - PADDING * 2) / 2;

  const getDotCoords = (index: number) => ({
    x: PADDING + (index % 3) * GAP,
    y: PADDING + Math.floor(index / 3) * GAP,
  });

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !disabled,
      onMoveShouldSetPanResponder: () => !disabled,
      onPanResponderGrant: (evt) => {
        if (disabled) return;
        if (timerComplete.current) clearTimeout(timerComplete.current);
        if (timerReset.current) clearTimeout(timerReset.current);
        
        patternRef.current = [];
        setPattern([]);
        handleTouch(evt.nativeEvent.locationX, evt.nativeEvent.locationY);
      },
      onPanResponderMove: (evt) => {
        if (disabled) return;
        setCurrentPos({ x: evt.nativeEvent.locationX, y: evt.nativeEvent.locationY });
        handleTouch(evt.nativeEvent.locationX, evt.nativeEvent.locationY);
      },
      onPanResponderRelease: () => {
        if (disabled) return;
        setCurrentPos(null);
        
        if (patternRef.current.length > 0) {
          const finalPattern = [...patternRef.current];
          
          timerComplete.current = setTimeout(() => {
            InteractionManager.runAfterInteractions(() => {
              onComplete(finalPattern);
            });
          }, 150);
          
          timerReset.current = setTimeout(() => {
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
      style={[
        styles.container, 
        { 
          width: containerSize, 
          height: containerSize, 
          backgroundColor: colors.surface, 
          borderColor: colors.border 
        }
      ]}
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        
        <Svg width="100%" height="100%">
          {pattern.length > 1 && pattern.slice(1).map((dot, index) => {
            const prevDot = pattern[index]; 
            const prev = getDotCoords(prevDot);
            const curr = getDotCoords(dot);
            return (
              <Line 
                key={`line-${prevDot}-${dot}`} 
                x1={prev.x} y1={prev.y} 
                x2={curr.x} y2={curr.y} 
                stroke={colors.primary} 
                strokeWidth="4" 
                strokeLinecap="round" 
              />
            );
          })}
          
          {currentPos && pattern.length > 0 && (
            <Line
              key="tracking-line"
              x1={getDotCoords(pattern[pattern.length - 1]).x}
              y1={getDotCoords(pattern[pattern.length - 1]).y}
              x2={currentPos.x}
              y2={currentPos.y}
              stroke={colors.primary} 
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
              key={`dot-${i}`}
              style={[
                styles.dotContainer,
                { left: coords.x, top: coords.y },
                isActive 
                  ? { borderColor: colors.primary, backgroundColor: colors.primary + '1A' } 
                  : { borderColor: colors.border, backgroundColor: 'transparent' }
              ]}
            >
              <View style={[styles.dotActive, { backgroundColor: colors.primary, opacity: isActive ? 1 : 0 }]} />
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 32,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 3,
  },
  dotContainer: {
    position: 'absolute',
    width: 56,
    height: 56,
    marginLeft: -28,
    marginTop: -28,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  dotActive: {
    width: 14,
    height: 14,
    borderRadius: 7,
  }
});