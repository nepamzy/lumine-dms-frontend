import { useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useShop } from "../hooks/useShop";
import AdminLoginModal from "../components/AdminLoginModal";
import FAQ from "../components/FAQ";
import Seo from "../components/Seo";
import BottleStory from "../components/home/BottleStory";
import FridgeHero from "../components/home/FridgeHero";
import HowItWorks from "../components/home/HowItWorks";
import ProfitSection from "../components/home/ProfitSection";
import WelcomeStrip from "../components/home/WelcomeStrip";
import WorkWithUs from "../components/home/WorkWithUs";

export default function Home() {
  const { user } = useAuth();
  const shop = useShop();
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const tapCount = useRef(0);
  const lastTapTime = useRef(0);

  // Hidden admin entry point: tap the Premium quality icon 3 times within
  // 2 seconds. Not linked or hinted at anywhere else on the site.
  const handleBadgeTap = () => {
    const now = Date.now();
    if (now - lastTapTime.current > 2000) tapCount.current = 0;
    tapCount.current += 1;
    lastTapTime.current = now;
    if (tapCount.current >= 3) {
      tapCount.current = 0;
      setShowAdminLogin(true);
    }
  };

  const selling = {
    products: shop.products,
    isDistributor: shop.isDistributor,
    totalPacks: shop.totalPacks,
    onPick: shop.onPick,
  };

  return (
    <>
      <Seo
        title="Vanilla yoghurt by the pack"
        description="Lumine yoghurt from Bonchris Industry Nig. Ltd, Kaduna. Full Cream, Lite and Sugar Free, in 35cl, 50cl and 1 litre. Order online from a quarter pack, delivered across Nigeria."
        path="/"
      />
      {user && <WelcomeStrip />}
      <FridgeHero {...selling} signedIn={Boolean(user)} />
      <HowItWorks />
      <ProfitSection {...selling} />
      <BottleStory onQualityTap={handleBadgeTap} />
      {!user && <WorkWithUs />}
      <FAQ />

      {shop.sheet}
      {showAdminLogin && <AdminLoginModal onClose={() => setShowAdminLogin(false)} />}
    </>
  );
}
