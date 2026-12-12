plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Version kommt aus der CI (Tag v1.2.3 → 1.2.3), lokal gelten die Standardwerte
val appVersionName = System.getenv("VERSION_NAME") ?: "0.1.0-dev"
val appVersionCode = (System.getenv("VERSION_CODE") ?: "1").toInt()
val keystoreFile = System.getenv("KEYSTORE_FILE")

android {
    namespace = "de.chrisdesigns.wurzelwerk"
    compileSdk = 34

    defaultConfig {
        applicationId = "de.chrisdesigns.wurzelwerk"
        minSdk = 26
        targetSdk = 34
        versionCode = appVersionCode
        versionName = appVersionName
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

    buildTypes {
        release {
            isMinifyEnabled = false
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
