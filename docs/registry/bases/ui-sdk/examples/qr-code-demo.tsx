import {
  QRCode,
  QRCodeCanvas,
  QRCodeSkeleton,
} from "@/registry/bases/ui-sdk/ui/qr-code";

export default function QRCodeDemo() {
  return (
    <QRCode value="https://diceui.com" size={200}>
      <QRCodeSkeleton />
      <QRCodeCanvas />
    </QRCode>
  );
}
