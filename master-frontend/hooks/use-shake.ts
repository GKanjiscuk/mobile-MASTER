import { useEffect, useRef } from 'react';
import { Accelerometer } from 'expo-sensors';
import { router, usePathname } from 'expo-router';
import { Vibration } from 'react-native';

const SHAKE_THRESHOLD = 2.5
const SHAKE_COOLDOWN = 2000

export function useShakeToOpen() {
  const lastShakeTime = useRef(0);
  const pathname = usePathname()

  useEffect(() => {
    Accelerometer.setUpdateInterval(100);

    const subscription = Accelerometer.addListener(({ x, y, z }) => {

      const gForce = Math.sqrt(x * x + y * y + z * z);

      if (gForce > SHAKE_THRESHOLD) {
        const now = Date.now();
        

        if (now - lastShakeTime.current > SHAKE_COOLDOWN && pathname !== '/new-transaction') {
          lastShakeTime.current = now;
          
    
          Vibration.vibrate([0, 150]);
          
    
          router.push('/new-transaction');
        }
      }
    });

    return () => subscription.remove();
  }, [pathname]);
}