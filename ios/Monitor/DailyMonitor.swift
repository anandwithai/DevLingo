import DeviceActivity

final class DailyMonitor: DeviceActivityMonitor {
    override func intervalDidStart(for activity: DeviceActivityName) {
        super.intervalDidStart(for: activity)
        if activity == Policy.name { Policy.apply() }
    }
}
