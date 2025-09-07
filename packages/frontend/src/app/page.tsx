import TickerDashboard from "@/components/TickerDashboard";
import Image from "next/image";

export default function Home() {
  return (
    <div className="container mx-auto p-4">
      <main className="flex justify-center">
        <TickerDashboard />
      </main>
    </div>
  );
}
