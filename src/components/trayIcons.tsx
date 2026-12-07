/**
 * The dock's tray icons (round 15, Figma Foundations "Tray icon/*", 389:20316 Wi-Fi,
 * 389:20327 Volume, 389:20337 Battery, 389:20345 Bluetooth, 389:20352 Notifications):
 * a 16 px grid, 1.5 px stroke, round caps and joins. Exported from Figma as SVG
 * (the same files are in public/icons/tray/); drawn in currentColor here.
 */
import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };
const base = (size: number, rest: SVGProps<SVGSVGElement>) => ({ width: size, height: size, viewBox: "0 0 16 16", fill: "none", "aria-hidden": true, ...rest });

export function TrayWifi({ size = 16, ...rest }: P) {
  return (
    <svg {...base(size, rest)}>
      <path d="M1.2 5.6C2.09187 4.70502 3.15164 3.99491 4.31854 3.51038C5.48544 3.02585 6.73651 2.77643 8 2.77643C9.26349 2.77643 10.5146 3.02585 11.6815 3.51038C12.8484 3.99491 13.9081 4.70502 14.8 5.6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
      <path d="M3.4 7.9C4.00372 7.29528 4.72075 6.81553 5.51007 6.4882C6.29939 6.16087 7.1455 5.99238 8 5.99238C8.8545 5.99238 9.70061 6.16087 10.4899 6.4882C11.2792 6.81553 11.9963 7.29528 12.6 7.9" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
      <path d="M5.6 10.2C6.23728 9.56492 7.1003 9.20832 8 9.20832C8.8997 9.20832 9.76272 9.56492 10.4 10.2" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
      <path d="M8 13.75C8.63513 13.75 9.15 13.2351 9.15 12.6C9.15 11.9649 8.63513 11.45 8 11.45C7.36487 11.45 6.85 11.9649 6.85 12.6C6.85 13.2351 7.36487 13.75 8 13.75Z" fill="currentColor"/>
    </svg>
  );
}

export function TrayVolume({ size = 16, ...rest }: P) {
  return (
    <svg {...base(size, rest)}>
      <path d="M2.25 6.1H4.35L7.5 3.5C7.83 3.23 8.25 3.46 8.25 3.89V12.11C8.25 12.54 7.83 12.77 7.5 12.5L4.35 9.9H2.25C2.09087 9.9 1.93826 9.83679 1.82574 9.72426C1.71321 9.61174 1.65 9.45913 1.65 9.3V6.7C1.65 6.54087 1.71321 6.38826 1.82574 6.27574C1.93826 6.16321 2.09087 6.1 2.25 6.1Z" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
      <path d="M10.6 5.9C11.1497 6.46079 11.4576 7.21474 11.4576 8C11.4576 8.78526 11.1497 9.53921 10.6 10.1" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
      <path d="M12.6 3.9C13.687 4.98761 14.2976 6.46234 14.2976 8C14.2976 9.53766 13.687 11.0124 12.6 12.1" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
    </svg>
  );
}

export function TrayBattery({ size = 16, ...rest }: P) {
  return (
    <svg {...base(size, rest)}>
      <path d="M3.25 4.5H10.75C11.8546 4.5 12.75 5.39543 12.75 6.5V9.5C12.75 10.6046 11.8546 11.5 10.75 11.5H3.25C2.14543 11.5 1.25 10.6046 1.25 9.5V6.5C1.25 5.39543 2.14543 4.5 3.25 4.5Z" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
      <path d="M14.5 6.75V9.25" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
      <path d="M8.25 6.25H3.75C3.33579 6.25 3 6.58579 3 7V9C3 9.41421 3.33579 9.75 3.75 9.75H8.25C8.66421 9.75 9 9.41421 9 9V7C9 6.58579 8.66421 6.25 8.25 6.25Z" fill="currentColor"/>
    </svg>
  );
}

export function TrayBluetooth({ size = 16, ...rest }: P) {
  return (
    <svg {...base(size, rest)}>
      <path d="M4.6001 5.1L11.2001 10.7L8.0001 13.5V2.5L11.2001 5.3L4.6001 10.9" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
    </svg>
  );
}

export function TrayNotifications({ size = 16, ...rest }: P) {
  return (
    <svg {...base(size, rest)}>
      <path d="M8.00003 2.25C7.00547 2.25 6.05165 2.64509 5.34838 3.34835C4.64512 4.05161 4.25003 5.00544 4.25003 6V8.4C4.25003 8.9 4.08003 9.38 3.77003 9.77L3.05003 10.67C2.74003 11.06 3.02003 11.65 3.52003 11.65H12.48C12.98 11.65 13.26 11.06 12.95 10.67L12.23 9.77C11.9196 9.38079 11.7504 8.89782 11.75 8.4V6C11.75 5.00544 11.3549 4.05161 10.6517 3.34835C9.94842 2.64509 8.9946 2.25 8.00003 2.25Z" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
      <path d="M6.5 13.3999C6.61366 13.7061 6.8183 13.9702 7.08645 14.1567C7.35459 14.3432 7.67338 14.4431 8 14.4431C8.32662 14.4431 8.64541 14.3432 8.91355 14.1567C9.1817 13.9702 9.38634 13.7061 9.5 13.3999" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor"/>
    </svg>
  );
}
