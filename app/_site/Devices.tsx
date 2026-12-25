import type { ReactNode } from "react";

export function Laptop({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`laptop ${className}`}>
      <div className="laptop-lid"><div className="laptop-screen">{children}</div></div>
      <div className="laptop-base" aria-hidden="true" />
    </div>
  );
}

export function Phone({ children, className = "", time = "9:41" }: { children: ReactNode; className?: string; time?: string }) {
  return (
    <div className={`phone ${className}`}>
      <div className="phone-screen">
        <div className="phone-status" aria-hidden="true">
          <span>{time}</span>
          <i />
          <svg viewBox="0 0 54 12" fill="currentColor">
            <rect x="0" y="7" width="2.600" height="4" rx=".8" /><rect x="4" y="5" width="2.600" height="6" rx=".8" /><rect x="8" y="3" width="2.600" height="8" rx=".8" /><rect x="12" y="1" width="2.600" height="10" rx=".8" />
            <path d="M23.500 2.200c2.100 0 4 .8 5.400 2.200l1-1A9 9 0 0 0 23.500.7a9 9 0 0 0-6.400 2.700l1 1a7.600 7.600 0 0 1 5.400-2.200zm0 3.300c1.200 0 2.300.5 3.100 1.300l1-1a5.800 5.800 0 0 0-8.200 0l1 1a4.400 4.400 0 0 1 3.100-1.300zm0 3.200c-.7 0-1.300.3-1.800.7l1.800 1.800 1.800-1.800a2.500 2.500 0 0 0-1.800-.7z" />
            <rect x="34.500" y="1" width="16" height="10" rx="3" fill="none" stroke="currentColor" opacity=".45" /><rect x="36" y="2.500" width="13" height="7" rx="1.700" /><rect x="51.500" y="4.300" width="1.400" height="3.400" rx=".7" opacity=".5" />
          </svg>
        </div>
        {children}
      </div>
    </div>
  );
}
