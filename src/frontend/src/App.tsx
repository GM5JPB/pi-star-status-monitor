import { Toaster } from "@/components/ui/sonner";
import Dashboard from "@/pages/Dashboard";

export default function App() {
  return (
    <>
      <Dashboard />
      <Toaster position="bottom-right" richColors closeButton />
    </>
  );
}
