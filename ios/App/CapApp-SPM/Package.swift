// swift-tools-version: 5.9
import PackageDescription

// DO NOT MODIFY THIS FILE - managed by Capacitor CLI commands
let package = Package(
    name: "CapApp-SPM",
    platforms: [.iOS(.v15)],
    products: [
        .library(
            name: "CapApp-SPM",
            targets: ["CapApp-SPM"])
    ],
    dependencies: [
        .package(url: "https://github.com/ionic-team/capacitor-swift-pm.git", exact: "8.4.1"),
        .package(name: "CapgoCapacitorHealth", path: "..\..\..\..\health_app\node_modules\.pnpm\@capgo+capacitor-health@8.11.4_@capacitor+core@8.4.1\node_modules\@capgo\capacitor-health"),
        .package(name: "CapacitorLocalNotifications", path: "..\..\..\..\health_app\node_modules\.pnpm\@capacitor+local-notifications@8.2.0_@capacitor+core@8.4.1\node_modules\@capacitor\local-notifications"),
        .package(name: "CapacitorShare", path: "..\..\..\..\health_app\node_modules\.pnpm\@capacitor+share@8.0.1_@capacitor+core@8.4.1\node_modules\@capacitor\share")
    ],
    targets: [
        .target(
            name: "CapApp-SPM",
            dependencies: [
                .product(name: "Capacitor", package: "capacitor-swift-pm"),
                .product(name: "Cordova", package: "capacitor-swift-pm"),
                .product(name: "CapgoCapacitorHealth", package: "CapgoCapacitorHealth"),
                .product(name: "CapacitorLocalNotifications", package: "CapacitorLocalNotifications"),
                .product(name: "CapacitorShare", package: "CapacitorShare")
            ]
        )
    ]
)
