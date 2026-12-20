// Native bottom tab bar for Flow on iOS 26+.
//
// A plain UITabBar added over the web view. Built with the iOS 26 SDK it is drawn with Liquid
// Glass by the system, and the web UI only has to react to the taps. No custom background or
// appearance is set on purpose: any of that would switch the glass material off.
//
// The functions at the bottom are called from Rust (src-tauri/src/ios_tabbar.rs) by C symbol name.

import AVFoundation
import UIKit

// Defined on the Rust side. Kind 0: tab tapped (value = index). Kind 1: bar height in points.
@_silgen_name("flow_tab_event")
private func flowTabEvent(_ kind: Int32, _ value: Double)

private final class GlassTabBar: UITabBar {
    var onHeightChange: ((CGFloat) -> Void)?
    private var lastHeight: CGFloat = -1

    override func layoutSubviews() {
        super.layoutSubviews()
        // Report the area the web view cannot use: the bar plus the home indicator below it.
        let occupied = bounds.height + (superview?.safeAreaInsets.bottom ?? 0)
        if abs(occupied - lastHeight) > 0.5 {
            lastHeight = occupied
            onHeightChange?(occupied)
        }
    }
}

final class FlowTabBar: NSObject, UITabBarDelegate {
    static let shared = FlowTabBar()

    private let bar = GlassTabBar()
    private var installed = false
    private var attempts = 0

    // Order matches TAB_ROUTES in src/components/layout/IosTabBridge.tsx.
    private let tabs: [(title: String, symbol: String)] = [
        ("Home", "house"),
        ("Subs", "rectangle.stack.badge.play"),
        ("Library", "books.vertical"),
    ]

    func install() {
        guard !installed else { return }
        guard let host = hostView() else {
            // The window is not up yet during early startup; try again shortly.
            attempts += 1
            if attempts < 50 {
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) { self.install() }
            }
            return
        }
        installed = true
        configureAudioSession()

        bar.delegate = self
        bar.items = tabs.enumerated().map { index, tab in
            UITabBarItem(title: tab.title, image: UIImage(systemName: tab.symbol), tag: index)
        }
        bar.selectedItem = bar.items?.first
        bar.onHeightChange = { height in flowTabEvent(1, Double(height)) }
        bar.translatesAutoresizingMaskIntoConstraints = false
        host.addSubview(bar)
        NSLayoutConstraint.activate([
            bar.leadingAnchor.constraint(equalTo: host.leadingAnchor),
            bar.trailingAnchor.constraint(equalTo: host.trailingAnchor),
            // Above the home indicator, not over it: the glass stays native, but nothing is clipped.
            bar.bottomAnchor.constraint(equalTo: host.safeAreaLayoutGuide.bottomAnchor),
        ])
    }

    func select(_ index: Int) {
        guard let items = bar.items, items.indices.contains(index) else { return }
        bar.selectedItem = items[index]
    }

    func setHidden(_ hidden: Bool) {
        UIView.animate(withDuration: 0.2) {
            self.bar.alpha = hidden ? 0 : 1
        }
        bar.isUserInteractionEnabled = !hidden
        flowTabEvent(1, hidden ? 0 : Double(currentHeight()))
    }

    /// The bar's height before its first layout pass is 0, so ask it how tall it wants to be.
    private func currentHeight() -> CGFloat {
        let safeBottom = bar.superview?.safeAreaInsets.bottom ?? 0
        if bar.bounds.height > 0 { return bar.bounds.height + safeBottom }
        let width = bar.superview?.bounds.width ?? UIScreen.main.bounds.width
        return bar.sizeThatFits(CGSize(width: width, height: 0)).height + safeBottom
    }

    func tabBar(_ tabBar: UITabBar, didSelect item: UITabBarItem) {
        flowTabEvent(0, Double(item.tag))
    }

    private func hostView() -> UIView? {
        let windows = UIApplication.shared.connectedScenes
            .compactMap { $0 as? UIWindowScene }
            .flatMap { $0.windows }
        let window = windows.first(where: { $0.isKeyWindow }) ?? windows.first
        return window?.rootViewController?.view
    }

    /// Lets video and music keep playing with the screen off (UIBackgroundModes = audio).
    /// Only the category is set; the web view activates the session when something plays.
    private func configureAudioSession() {
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .moviePlayback)
    }
}

@_cdecl("flow_tabbar_install")
public func flow_tabbar_install() {
    DispatchQueue.main.async { FlowTabBar.shared.install() }
}

@_cdecl("flow_tabbar_select")
public func flow_tabbar_select(_ index: Int32) {
    DispatchQueue.main.async { FlowTabBar.shared.select(Int(index)) }
}

@_cdecl("flow_tabbar_set_hidden")
public func flow_tabbar_set_hidden(_ hidden: Bool) {
    DispatchQueue.main.async { FlowTabBar.shared.setHidden(hidden) }
}
