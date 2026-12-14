import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
export function CountUp({ target, duration = 600, className }) {
    const [display, setDisplay] = useState(target);
    const prevRef = useRef(target);
    useEffect(() => {
        const start = prevRef.current;
        if (start === target) {
            setDisplay(target);
            return;
        }
        const diff = target - start;
        const startTime = performance.now();
        let rafId = 0;
        const tick = (now) => {
            const progress = Math.min((now - startTime) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const val = Math.round(start + diff * eased);
            setDisplay(val);
            if (progress < 1) {
                rafId = requestAnimationFrame(tick);
            }
            else {
                prevRef.current = target;
            }
        };
        rafId = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(rafId);
    }, [target, duration]);
    return _jsx("span", { className: className, children: display });
}
