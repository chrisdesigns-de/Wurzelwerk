plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val keystoreFile = System.getenv("KEYSTORE_FILE")

android {
    namespace = "de.chrisdesigns.wurzelwerk"
    compileSdk = 36

    defaultConfig {
        applicationId = "de.chrisdesigns.wurzelwerk"
        minSdk = 26
        targetSdk = 36
        // Für eine neue Version beide Werte erhöhen (Schema: 1.2.3 → 10203).
        // Die CI veröffentlicht automatisch ein Release, sobald es für versionName noch keinen Tag gibt.
        versionCode = 1100
        versionName = "0.11.0"
        // Die Weboberfläche trägt dieselbe Versionsnummer (js/config.js); der Build bricht ab, wenn sie abweicht.
        val webVersion = Regex("version:\\s*'([^']+)'")
            .find(file("src/main/assets/www/js/config.js").readText())?.groupValues?.get(1)
        check(webVersion == versionName) { "js/config.js hat Version $webVersion, erwartet $versionName" }
    }

    signingConfigs {
        if (keystoreFile != null) {
            create("release") {
                storeFile = file(keystoreFile)
                storePassword = System.getenv("KEYSTORE_PASSWORD")
                keyAlias = System.getenv("KEY_ALIAS")
                keyPassword = System.getenv("KEY_PASSWORD")
            }
        }
    }

    // Für reproduzierbare Builds: keine verschlüsselten Abhängigkeitsdaten (nur Google lesbar) und keine Git-Infos ins APK
    dependenciesInfo {
        includeInApk = false
        includeInBundle = false
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            vcsInfo.include = false
            if (keystoreFile != null) signingConfig = signingConfigs.getByName("release")
        }
        debug {
            applicationIdSuffix = ".debug"
            versionNameSuffix = "-debug"
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
    buildFeatures {
        buildConfig = true
    }
    lint {
        abortOnError = false
        checkReleaseBuilds = false
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.webkit:webkit:1.11.0")
    implementation("androidx.work:work-runtime-ktx:2.9.1")

    // Offline-Karten (Mapsforge, freie Software, ohne Google-Dienste)
    implementation("org.mapsforge:mapsforge-core:0.21.0")
    implementation("org.mapsforge:mapsforge-map:0.21.0")
    implementation("org.mapsforge:mapsforge-map-reader:0.21.0")
    implementation("org.mapsforge:mapsforge-map-android:0.21.0")
    implementation("org.mapsforge:mapsforge-themes:0.21.0")
    implementation("com.caverock:androidsvg:1.4")
}
