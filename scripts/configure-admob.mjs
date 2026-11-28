import fs from "node:fs";

const config = JSON.parse(fs.readFileSync("admob-config.json", "utf8"));
const manifestPath = "android/app/src/main/AndroidManifest.xml";
const stringsPath = "android/app/src/main/res/values/strings.xml";
const esc = value => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
let manifest = fs.readFileSync(manifestPath, "utf8");
if (!manifest.includes('com.google.android.gms.ads.APPLICATION_ID')) {
  manifest = manifest.replace("</application>", '    <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="@string/admob_app_id" />\n  </application>');
  fs.writeFileSync(manifestPath, manifest);
}
let strings = fs.readFileSync(stringsPath, "utf8");
strings = strings.replace(/\s*<string name="admob_app_id">[\s\S]*?<\/string>/, "");
strings = strings.replace("</resources>", '    <string name="admob_app_id">' + esc(config.appId) + '</string>\n</resources>');
fs.writeFileSync(stringsPath, strings);
console.log("Configured AdMob app ID; test mode =", Boolean(config.isTesting));
