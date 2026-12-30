import org.jetbrains.compose.ComposeBuildConfig
import org.jetbrains.kotlin.gradle.ExperimentalWasmDsl

plugins {
    alias(libs.plugins.kotlinMultiplatform)
    alias(libs.plugins.composeMultiplatform)
    alias(libs.plugins.composeCompiler)
    alias(libs.plugins.aboutLibraries)
    alias(libs.plugins.detekt)
    alias(libs.plugins.ktlint)
}

detekt {
    buildUponDefaultConfig = true
    config.from(
        resources.text.fromUri("https://raw.githubusercontent.com/yuyuyuyuyu-dev/repo-config/main/detekt.yml").asFile(),
    )
    source.setFrom("src")
}

ktlint {
    version =
        libs.versions.ktlint.cli
            .get()
    filter {
        val buildPath =
            layout.buildDirectory
                .get()
                .asFile.path + File.separator
        exclude { it.file.path.startsWith(buildPath) }
    }
}

kotlin {
    @OptIn(ExperimentalWasmDsl::class)
    wasmJs {
        browser()
        binaries.executable()
    }

    sourceSets {
        commonMain.dependencies {
            implementation(libs.compose.runtime)
            implementation(libs.compose.foundation)
            // material3 is versioned separately from the rest of Compose Multiplatform,
            // so the version the plugin was built against is the one to use
            implementation("org.jetbrains.compose.material3:material3:${ComposeBuildConfig.composeMaterial3Version}")
            implementation(libs.compose.ui)
            implementation(libs.compose.uiToolingPreview)
            implementation(libs.androidx.lifecycle.viewmodelCompose)
            implementation(libs.androidx.lifecycle.runtimeCompose)
            implementation(libs.my.composables)
            implementation(libs.aboutLibraries.composeCore)
            implementation(libs.compose.componentsResources)
        }
        commonTest.dependencies {
            implementation(libs.kotlin.test)
            implementation(libs.compose.uiTest)
        }
        webMain.dependencies {
            implementation(libs.wrappers.browser)
        }
    }
}

val aboutLibrariesResources = layout.buildDirectory.dir("generated/aboutLibrariesComposeResources")

aboutLibraries {
    export {
        outputFile = aboutLibrariesResources.map { it.file("files/aboutlibraries.json") }
    }
}

compose.resources {
    customDirectory(
        sourceSetName = "commonMain",
        directoryProvider = tasks.named("exportLibraryDefinitions").map { aboutLibrariesResources.get() },
    )
}
