import { Capacitor } from "@capacitor/core";
import { AdMob, AdmobConsentStatus, BannerAdPosition, BannerAdSize } from "@capacitor-community/admob";
import config from "./admob-config.json";

async function startAds() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    let consent = await AdMob.requestConsentInfo();
    if (consent.isConsentFormAvailable && consent.status === AdmobConsentStatus.REQUIRED) {
      consent = await AdMob.showConsentForm();
    }
    if (!consent.canRequestAds) return;
    await AdMob.initialize();
    await AdMob.showBanner({
      adId: config.bannerAdUnitId,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
      isTesting: config.isTesting
    });
  } catch (error) {
    console.warn("AdMob is unavailable; game will continue without ads.", error);
  }
}
window.addEventListener("load", () => { void startAds(); });
