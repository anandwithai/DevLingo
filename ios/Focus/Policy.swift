import Foundation
import FamilyControls
import ManagedSettings
import DeviceActivity

enum Policy {
    static let name = DeviceActivityName("devlingo.daily")
    static let store = ManagedSettingsStore(named: .init("devlingo.focus"))
    static var enabled: Bool { Shared.defaults?.bool(forKey: "enabled") == true }
    static var selection: FamilyActivitySelection {
        guard let data = Shared.defaults?.data(forKey: "selection"),
              let value = try? JSONDecoder().decode(FamilyActivitySelection.self, from: data)
        else { return FamilyActivitySelection() }
        return value
    }
    static func apply() {
        let tokens = selection.applicationTokens
        guard enabled, !tokens.isEmpty, tokens.count <= 50,
              Shared.defaults?.string(forKey: "earned") != ProgressSnapshot.dayKey()
        else {
            store.clearAllSettings()
            return
        }
        store.shield.applications = tokens
    }
}
