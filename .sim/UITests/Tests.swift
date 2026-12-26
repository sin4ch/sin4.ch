import XCTest
final class Tests: XCTestCase {
  let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
  func note(_ s: String) { print("STEP \(Date().timeIntervalSince1970) \(s)") }
  func shot(_ name: String) {
    note(name)
    let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
    a.name = name; a.lifetime = .keepAlways; add(a)
  }
  func at(_ y: Double) -> XCUICoordinate { safari.coordinate(withNormalizedOffset: CGVector(dx: 0.6, dy: y)) }
  func drag(_ a: Double, _ b: Double, _ v: Double, hold: Double = 0) {
    at(a).press(forDuration: 0.02, thenDragTo: at(b), withVelocity: XCUIGestureVelocity(rawValue: CGFloat(v)), thenHoldForDuration: hold)
  }
  func testVariants() {
    continueAfterFailure = true
    safari.launch(); sleep(4)
    shot("00-safari")
    for label in ["Continue", "Not Now", "Close"] where safari.buttons[label].exists { safari.buttons[label].firstMatch.tap(); sleep(1) }
    let variants = ProcessInfo.processInfo.environment["VARIANTS"]!.split(separator: " ")
    for (i, v) in variants.enumerated() {
      let base = "http://localhost:\(8130 + i)/"
      safari.open(URL(string: base)!); sleep(5); shot("\(v)-0-home")
      safari.open(URL(string: base + "speaking")!); sleep(5); shot("\(v)-1-rest")
      drag(0.6, 0.35, 250, hold: 0.3); sleep(2); shot("\(v)-2-scrolled")
      drag(0.7, 0.3, 1500); sleep(3); shot("\(v)-3-flicked")
      drag(0.3, 0.8, 2500); drag(0.3, 0.8, 2500); drag(0.3, 0.8, 2500); note("\(v) flicked to top"); sleep(3); shot("\(v)-4-back-at-top")
      drag(0.4, 0.65, 400, hold: 0.4); note("\(v) pulled"); sleep(3); shot("\(v)-5-after-pull")
    }
  }
}
