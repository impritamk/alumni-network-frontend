const fs = require("fs");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const androidDir = path.join(rootDir, "android");
const appDir = path.join(androidDir, "app");
const buildGradlePath = path.join(appDir, "build.gradle");
const resDir = path.join(appDir, "src", "main", "res");
const customResDir = path.join(rootDir, "resources", "android", "res");

const PACKAGE_NAME = "app.vercel.alumni_network_frontend_sepia.twa";
const APP_NAME = "ConnectAlumni";
const VERSION_CODE = 2; // Previous APKPure TWA release was versionCode 1
const VERSION_NAME = "2.0.0";

if (!fs.existsSync(androidDir)) {
  console.error("android/ directory not found. Run `npx cap add android` first.");
  process.exit(1);
}

function copyDirRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

// 1. Copy generated ConnectAlumni green launcher icons & splash screens
copyDirRecursive(customResDir, resDir);

// 2. Ensure green theme colors.xml
const valuesDir = path.join(resDir, "values");
fs.mkdirSync(valuesDir, { recursive: true });
fs.writeFileSync(
  path.join(valuesDir, "colors.xml"),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="colorPrimary">#059669</color>
    <color name="colorPrimaryDark">#064E3B</color>
    <color name="colorAccent">#10B981</color>
</resources>
`,
  "utf8"
);

// 3. Update strings.xml app_name, title_activity_main, and package metadata
const stringsPath = path.join(valuesDir, "strings.xml");
if (fs.existsSync(stringsPath)) {
  let stringsXml = fs.readFileSync(stringsPath, "utf8");
  const replaceTag = (xml, name, value) => {
    const re = new RegExp(`(<string name="${name}">)([\\s\\S]*?)(<\\/string>)`);
    if (re.test(xml)) {
      return xml.replace(re, `$1${value}$3`);
    }
    return xml.replace("</resources>", `    <string name="${name}">${value}</string>\n</resources>`);
  };
  stringsXml = replaceTag(stringsXml, "app_name", APP_NAME);
  stringsXml = replaceTag(stringsXml, "title_activity_main", APP_NAME);
  stringsXml = replaceTag(stringsXml, "package_name", PACKAGE_NAME);
  stringsXml = replaceTag(stringsXml, "custom_url_scheme", PACKAGE_NAME);
  fs.writeFileSync(stringsPath, stringsXml, "utf8");
}

// 4. Patch android/app/build.gradle (applicationId, namespace, versionCode/Name, release signing)
if (fs.existsSync(buildGradlePath)) {
  let gradle = fs.readFileSync(buildGradlePath, "utf8");

  gradle = gradle.replace(/namespace\s+["'][^"']+["']/, `namespace "${PACKAGE_NAME}"`);
  gradle = gradle.replace(/applicationId\s+["'][^"']+["']/, `applicationId "${PACKAGE_NAME}"`);
  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${VERSION_CODE}`);
  gradle = gradle.replace(/versionName\s+["'][^"']+["']/, `versionName "${VERSION_NAME}"`);

  if (!gradle.includes("signingConfigs")) {
    gradle = gradle.replace(
      /buildTypes\s*\{/,
      `signingConfigs {
        release {
            def ksPath = System.getenv("KEYSTORE_PATH") ?: "release.keystore"
            def ksFile = file(ksPath)
            if (ksFile.exists()) {
                storeFile ksFile
                storePassword System.getenv("KEYSTORE_PASSWORD") ?: ""
                keyAlias System.getenv("KEY_ALIAS") ?: ""
                keyPassword System.getenv("KEY_PASSWORD") ?: ""
            }
        }
    }
    buildTypes {`
    );
  }

  if (!gradle.includes("signingConfig signingConfigs.release")) {
    gradle = gradle.replace(
      /(release\s*\{[\s\S]*?)(minifyEnabled\s+\w+)/,
      `$1$2
            if ((System.getenv("KEYSTORE_PATH") && file(System.getenv("KEYSTORE_PATH")).exists()) || file("release.keystore").exists()) {
                signingConfig signingConfigs.release
            }`
    );
  }

  fs.writeFileSync(buildGradlePath, gradle, "utf8");
}

console.log(`Configured Android app (${PACKAGE_NAME}, v${VERSION_NAME} / ${VERSION_CODE}).`);
