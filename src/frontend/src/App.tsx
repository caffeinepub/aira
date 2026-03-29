import { Toaster } from "@/components/ui/sonner";
import { useState } from "react";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import ProfileSetupModal from "./components/ProfileSetupModal";
import { useInternetIdentity } from "./hooks/useInternetIdentity";
import { useGetCallerUserProfile } from "./hooks/useQueries";
import Create from "./pages/Create";
import Discover from "./pages/Discover";
import Home from "./pages/Home";
import Library from "./pages/Library";

type Page = "home" | "create" | "discover" | "library";

export default function App() {
  const [page, setPage] = useState<Page>("home");
  const [searchQuery, setSearchQuery] = useState("");
  const { identity } = useInternetIdentity();
  const {
    data: profile,
    isLoading: profileLoading,
    isFetched,
  } = useGetCallerUserProfile();

  const isAuthenticated = !!identity;
  const showProfileSetup =
    isAuthenticated && !profileLoading && isFetched && profile === null;

  const handleNavigate = (p: Page) => {
    setPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar
        currentPage={page}
        onNavigate={handleNavigate}
        searchQuery={searchQuery}
        onSearchChange={(q) => {
          setSearchQuery(q);
          if (page !== "home" && page !== "discover") setPage("home");
        }}
      />

      {page === "home" && (
        <Home searchQuery={searchQuery} onNavigate={handleNavigate} />
      )}
      {page === "create" && <Create />}
      {page === "discover" && <Discover />}
      {page === "library" && <Library onNavigate={handleNavigate} />}

      <Footer />

      <ProfileSetupModal open={showProfileSetup} />
      <Toaster richColors position="bottom-right" />
    </div>
  );
}
