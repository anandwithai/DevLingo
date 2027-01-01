import Foundation

struct ProgressSnapshot: Codable, Equatable {
    let day: String
    let streak: Int
    let complete: Bool
    let finished: Int
    let required: Int

    static func dayKey(_ date: Date = Date()) -> String {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = .autoupdatingCurrent
        let c = calendar.dateComponents([.year, .month, .day], from: date)
        return String(format: "%04d-%02d-%02d", c.year!, c.month!, c.day!)
    }

    var valid: Bool {
        day == Self.dayKey() && (1...15).contains(required) &&
        (0...required).contains(finished) && complete == (finished == required)
        && streak >= 0 && (!complete || streak > 0)
    }
}

enum Shared {
    static let group: String = {
        var id = Bundle.main.bundleIdentifier!
        if Bundle.main.bundleURL.pathExtension == "appex" {
            id = String(id.split(separator: ".").dropLast().joined(separator: "."))
        }
        return "group." + id
    }()
    static var defaults: UserDefaults? {
        guard FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group) != nil else { return nil }
        return UserDefaults(suiteName: group)
    }
    static var snapshot: ProgressSnapshot? {
        get {
            guard let data = defaults?.data(forKey: "progress") else { return nil }
            return try? JSONDecoder().decode(ProgressSnapshot.self, from: data)
        }
        set {
            if let value = newValue, let data = try? JSONEncoder().encode(value) {
                defaults?.set(data, forKey: "progress")
            } else { defaults?.removeObject(forKey: "progress") }
        }
    }
}
